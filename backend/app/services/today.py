"""회원별 '오늘의 추천'(GET /api/me/today)과 그 재료인 AI 관심 단어 저장.

오늘의 추천 = 저장된 프로필로 자격이 되는 정책만 남기고(규칙 판정), 관심 단어와 가까운 순서로 정렬해(AI),
상위 몇 개를 AI로 판단해 고른 것이다. 새 AI 기능은 없고 POST /api/recommend와 같은 단계를 그대로 쓴다.
"""
from __future__ import annotations

import hashlib
import json
from datetime import date, datetime, time, timedelta

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from ..errors import ApiError
from ..extensions import db
from ..models import DailyRecommendation, Policy, User
from . import ai_adapter, recommend, serializers, validators

PICKS = 5  # 오늘의 추천으로 보여 줄 수
JUDGE_TOP = 10  # AI로 자격을 판단할 상위 정책 수 (추천 한 페이지와 같다). 그중 불가를 빼고 PICKS개를 고른다
NEW_DAYS = 30  # '새로 올라온 정책'으로 볼 기간. 7일이면 실제 데이터에서 1건뿐이라 화면이 비어 보인다
NEW_LIMIT = 5
KEYWORDS_FRESH_DAYS = 14  # 이보다 오래된 관심 단어는 '최근 관심'이 아니라서 쓰지 않는다
VERSION = 1  # 응답 형식을 바꾸면 올린다. 저장해 둔 예전 형식 결과를 다시 쓰지 않게 한다


def remember_keywords(user: User, keywords: list[str] | None) -> None:
    """추천 요청에서 AI가 뽑은 관심 단어를 회원 정보에 저장한다.

    단어를 못 뽑았으면(빈 결과·AI 실패) 예전 단어를 지우지 않는다.
    동의하지 않은 회원에게는 저장하지 않는다. 그 자리에서 쓰고 버리는 것까지는 동의 없이 하되,
    남겨 두고 다음 추천에 쓰는 것부터 동의를 받는다는 기준이다.
    """
    if not user.chat_consent:
        return
    words = [w for w in (keywords or []) if isinstance(w, str) and w.strip()]
    if not words:
        return
    user.ai_keywords = words
    user.ai_keywords_updated_at = datetime.now()
    db.session.commit()


def _fresh_keywords(user: User, now: datetime) -> list[str]:
    if not user.ai_keywords or not user.ai_keywords_updated_at:
        return []
    if now - user.ai_keywords_updated_at > timedelta(days=KEYWORDS_FRESH_DAYS):
        return []
    return list(user.ai_keywords)


def _basis(keywords: list[str], updated_at: datetime | None) -> dict:
    if keywords:
        return {
            "type": "keywords",
            "keywords": keywords,
            "keywords_updated_at": updated_at.isoformat() if updated_at else None,
            "text": f"최근 관심 '{'·'.join(keywords[:3])}' 기준",
        }
    return {"type": "profile", "keywords": [], "keywords_updated_at": None, "text": "내 조건 기준"}


def _new_for_me(ranked_ids: list[str], today: date) -> dict:
    # GET /api/policies?days= 와 같은 기준이다 (최초 등록일 기준, 등록일 모르는 정책은 빼기)
    since = datetime.combine(today - timedelta(days=NEW_DAYS), time.min)
    rows = list(
        db.session.scalars(
            select(Policy)
            .where(Policy.policy_id.in_(ranked_ids), Policy.first_registered_at >= since)
            .order_by(Policy.first_registered_at.desc(), Policy.policy_id.desc())
        )
    )
    return {"days": NEW_DAYS, "total": len(rows), "results": [serializers.policy_summary(p, today) for p in rows[:NEW_LIMIT]]}


def _empty(today: date, status: str, message: str) -> dict:
    return {
        "status": status,
        "message": message,
        "date": today.isoformat(),
        "basis": None,
        "picks": [],
        "new_for_me": {"days": NEW_DAYS, "total": 0, "results": []},
        "cached": False,
    }


def build_today(user: User, today: date, batch_size: int) -> dict:
    body = serializers.user_me(user)["profile"]
    if not body["birth_date"]:
        return _empty(today, "profile_needed", "프로필에 생년월일을 넣으면 오늘의 추천을 볼 수 있습니다.")

    keywords = _fresh_keywords(user, datetime.now())
    try:
        # 저장된 프로필은 추천 요청 바디와 같은 모양이라 그대로 넣는다. 관심 단어는 상황 문장 자리에 넣는다
        profile = validators.parse_recommend_request({**body, "message": " ".join(keywords)}, today, JUDGE_TOP, JUDGE_TOP)
    except ApiError as e:
        # 지역 목록이 바뀌어서 저장된 코드가 더는 없는 경우 등
        return _empty(today, "profile_needed", f"프로필을 다시 저장해 주세요: {e.message}")

    input_hash = hashlib.sha1(
        json.dumps({"v": VERSION, "profile": body, "keywords": keywords}, sort_keys=True, ensure_ascii=False).encode()
    ).hexdigest()
    saved = db.session.get(DailyRecommendation, user.id)
    if saved and saved.day == today and saved.input_hash == input_hash:
        return {**saved.payload, "cached": True}

    candidate_ids, rule_checks, same_name_keys = recommend.find_candidates(profile, today)
    ranked = recommend.rank(profile, candidate_ids, same_name_keys)
    judged = recommend.judge(profile, ranked[:JUDGE_TOP], rule_checks, today, batch_size)
    payload = {
        "status": "ok",
        "message": "",
        "date": today.isoformat(),
        "basis": _basis(keywords, user.ai_keywords_updated_at if keywords else None),
        "picks": [r for r in judged if r["eligibility"] != "ineligible"][:PICKS],
        "new_for_me": _new_for_me(ranked, today),
    }

    # AI가 실패해서 규칙 기반 결과로 대신한 경우는 저장하지 않는다. 다음 요청에서 다시 AI로 계산한다
    if not ai_adapter.degraded():
        _save(user.id, today, input_hash, payload)
    return {**payload, "cached": False}


def _save(user_id: int, today: date, input_hash: str, payload: dict) -> None:
    row = db.session.get(DailyRecommendation, user_id) or DailyRecommendation(user_id=user_id)
    row.day, row.input_hash, row.payload, row.created_at = today, input_hash, payload, datetime.now()
    db.session.add(row)
    try:
        db.session.commit()
    except IntegrityError:
        # 같은 회원의 요청 두 개가 동시에 처음 저장하려 한 경우다. 결과는 같으니 하나만 남으면 된다
        db.session.rollback()


def clear_cache() -> int:
    """정책을 새로 받으면 저장해 둔 오늘의 추천을 모두 지운다. 지워진 정책이 추천에 남아 있지 않게 하려는 것이다."""
    n = db.session.query(DailyRecommendation).delete()
    db.session.commit()
    return n
