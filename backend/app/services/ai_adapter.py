# AI 모듈이 오류를 내거나 형식이 다른 값을 줘도 응답이 깨지지 않도록 여기서 정리한다
from __future__ import annotations

import logging
import sys

from flask import g, has_app_context

from ..config import ROOT_DIR
from . import codes

if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

import ai  # noqa: E402

log = logging.getLogger(__name__)


def _mark_degraded() -> None:
    # 이번 요청에서 AI 대신 규칙 기반 결과를 썼다는 표시다. 오늘의 추천이 이 결과를 하루 동안 저장하지 않게 한다
    if has_app_context():
        g.ai_degraded = True


def degraded() -> bool:
    return has_app_context() and bool(g.get("ai_degraded"))

ELIGIBILITY = {"eligible", "check_needed", "ineligible"}
REASON_RESULTS = {"met", "unmet", "unknown"}
UNDERSTOOD_ENUMS = ("job_status", "education", "marital_status")
MAX_KEYWORDS = 5


def rank_policies(profile: dict, candidate_ids: list[str]) -> list[str]:
    if not candidate_ids:
        return []
    try:
        ranked = list(ai.rank_policies(profile, list(candidate_ids)))
    except Exception:
        log.exception("ai.rank_policies 실패 → 기본 순서 사용")
        _mark_degraded()
        return list(candidate_ids)
    allowed = set(candidate_ids)
    ordered = [i for i in dict.fromkeys(ranked) if i in allowed]
    seen = set(ordered)
    return ordered + [i for i in candidate_ids if i not in seen]


def _clean_judgment(j: dict, fallback: dict) -> dict:
    eligibility = j.get("eligibility")
    if eligibility not in ELIGIBILITY:
        eligibility = "check_needed"
    reasons = []
    for r in j.get("reasons") or []:
        if isinstance(r, dict) and r.get("result") in REASON_RESULTS:
            reasons.append(
                {"condition": str(r.get("condition", "")), "result": r["result"], "detail": str(r.get("detail", ""))}
            )
    docs = j.get("documents")
    return {
        "eligibility": eligibility,
        "reasons": reasons or fallback["reasons"],
        "documents": [str(d) for d in docs] if isinstance(docs, list) else fallback["documents"],
        "source_text": str(j.get("source_text") or ""),
    }


def judge_policies(profile: dict, policies: list[dict]) -> dict[str, dict]:
    fallbacks = {
        p["policy_id"]: {
            "eligibility": "check_needed",
            "reasons": p.get("rule_checks", []),
            "documents": p.get("documents", []),
            "source_text": "",
        }
        for p in policies
    }
    try:
        judged = ai.judge_policies(profile, policies) or []
    except Exception:
        log.exception("ai.judge_policies 실패 → 규칙 기반 결과 사용")
        _mark_degraded()
        return fallbacks
    out = dict(fallbacks)
    for j in judged:
        pid = j.get("policy_id") if isinstance(j, dict) else None
        if pid in fallbacks:
            out[pid] = _clean_judgment(j, fallbacks[pid])
    return out


def _str_list(value, limit: int) -> list[str]:
    if not isinstance(value, list):
        return []
    items = [str(v).strip() for v in value if str(v).strip()]
    return list(dict.fromkeys(items))[:limit]


def understand_message(message: str) -> dict | None:
    """상황 문장에서 AI가 뽑은 조건을 화면의 '이렇게 이해했어요'용으로 돌려준다.

    판정에는 쓰지 않는다. 사용자가 직접 고른 값을 AI 추측으로 덮어쓰면 안 되기 때문이다.
    """
    if not (message or "").strip():
        return None
    try:
        raw = ai.understand_message(message) or {}
    except Exception:
        log.exception("ai.understand_message 실패 → 이해한 조건 없음으로 응답")
        return None
    if not isinstance(raw, dict) or not raw:
        return None
    understood = {key: (raw.get(key) if raw.get(key) in codes.REQUEST_ENUMS[key] else None) for key in UNDERSTOOD_ENUMS}
    understood["categories"] = [c for c in _str_list(raw.get("categories"), len(codes.CATEGORIES)) if c in codes.CATEGORIES]
    understood["keywords"] = _str_list(raw.get("keywords"), MAX_KEYWORDS)
    understood["summary"] = str(raw.get("summary") or "")
    return understood


def mask_personal_info(text: str) -> str:
    """글에서 전화번호·이메일·주민번호를 가린다. 대화를 DB에 저장하기 전에 쓴다.

    AI 쪽이 Gemini로 보내기 전에 쓰는 것과 같은 함수다. 보내는 쪽만 가리고 저장하는 쪽을
    두면, 외부로는 안 나가도 우리 DB에 평문으로 남는다.
    키가 없어도 도는 정규식이라 실패할 일이 없어서 try/except를 두지 않는다.
    """
    return ai.mask_personal_info(text)


def keywords_from_chat(messages: list[str]) -> list[str]:
    """챗봇에서 사용자가 한 말들로 관심 단어를 뽑는다. 「오늘의 추천」 정렬에 쓴다.

    추천 요청의 상황 문장만 쓰던 것을 챗봇 대화까지 넓힌 것이다.
    실패하면 빈 목록을 돌려준다. 호출한 쪽은 빈 목록일 때 예전 단어를 덮어쓰지 않는다.
    """
    if not messages:
        return []
    try:
        raw = ai.keywords_from_chat(messages)
    except Exception:
        log.exception("ai.keywords_from_chat 실패 → 관심 단어 없음으로 응답")
        return []
    return _str_list(raw, MAX_KEYWORDS)


def refresh_search_index(echo=print) -> int | None:
    """정책 수집 뒤 AI 검색 색인(Chroma)에 새 정책·바뀐 정책을 반영한다. 안 바뀐 정책은 건너뛴다.

    색인에 없는 정책은 추천 순위 맨 뒤로 밀리고 챗봇 검색에도 안 잡히므로, 수집할 때마다 같이 돌린다.
    Gemini 키가 없으면(stub 모드) 아무것도 하지 않고 None을 돌려준다. 실패해도 수집은 끝난 상태로 둔다.
    """
    if not ai.settings.GEMINI_API_KEY:
        return None
    try:
        from ai.vector_store import build_index

        return build_index(echo=echo)
    except Exception as e:
        log.exception("AI 검색 색인 갱신 실패")
        echo(f"⚠ AI 검색 색인 갱신 실패: {type(e).__name__}: {e} (나중에 python -m ai.build_index 로 이어서 할 수 있음)")
        return None


CHAT_FALLBACK = "지금은 답변을 만들 수 없어요. 잠시 후 다시 질문해 주세요."


def _recommend_for_chat(profile: dict) -> dict:
    # AI 상담이 대화로 모은 조건(정책 찾기 요청과 같은 모양)으로 정책 찾기와 같은 추천을 돌린다
    # AI 모듈이 백엔드 코드를 직접 부르지 않도록 이 함수를 넘겨준다
    from flask import current_app

    from ..utils import today_kst
    from . import recommend  # recommend가 이 파일을 불러서, 파일 맨 위에서 부르면 서로 꼬인다

    return recommend.recommend(profile, today_kst(), current_app.config["AI_BATCH_SIZE"])


def answer_question(question: str, policy: dict | None, history: list[dict], region_code: str | None = None) -> dict:
    # region_code를 주면 AI가 그 지역·전국 정책을 먼저 찾는다. 없으면 전과 똑같이 동작한다
    # 정책을 안 고른 상담에서 나이·지역을 알면 AI가 _recommend_for_chat으로 정책 찾기와 같은 추천을 돌린다
    try:
        result = ai.answer_question(question, policy, history, region_code, recommend=_recommend_for_chat)
    except Exception:
        # AI 쪽은 답변 생성 실패만 잡는다. 그 전의 정책 검색(임베딩)이 한도 초과 등으로 실패하면 여기까지 올라온다
        log.exception("ai.answer_question 실패 → 안내 문장으로 응답")
        return {"answer": CHAT_FALLBACK, "sources": [], "conditions": [], "quick_replies": []}
    if not isinstance(result, dict):
        result = {}
    # name(정책 이름), url(공고 링크)은 화면에서 근거를 하이퍼링크로 보여주기 위해 함께 넘긴다
    sources = [
        {
            "policy_id": str(s.get("policy_id", "")),
            "text": str(s.get("text", "")),
            "name": str(s.get("name") or ""),
            "url": str(s.get("url") or ""),
        }
        for s in result.get("sources") or []
        if isinstance(s, dict)
    ]
    # conditions: AI 상담이 정책을 찾을 때 실제로 쓴 조건 (화면에서 칩으로 보여 주고 고칠 수 있게), quick_replies: 대답 버튼 글
    conditions = [
        {"key": str(c.get("key", "")), "label": str(c.get("label", "")), "value": str(c.get("value", ""))}
        for c in result.get("conditions") or []
        if isinstance(c, dict)
    ][:10]
    quick_replies = [str(q)[:30] for q in result.get("quick_replies") or [] if isinstance(q, str) and q.strip()][:6]
    # 빈 답이 오면 화면에 빈 말풍선이 뜨므로 안내 문장으로 바꾼다
    return {
        "answer": str(result.get("answer") or CHAT_FALLBACK),
        "sources": sources,
        "conditions": conditions,
        "quick_replies": quick_replies,
    }
