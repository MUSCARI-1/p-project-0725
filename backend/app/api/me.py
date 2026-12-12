from datetime import datetime

from flask import current_app, jsonify, request
from sqlalchemy import func, select

from .. import limits
from ..errors import invalid, not_found
from ..extensions import db
from ..models import Policy, UserFavorite
from ..services import auth as auth_service
from ..services import chats as chats_service
from ..services import serializers
from ..services import today as today_service
from ..services.validators import parse_chat_consent, parse_delete_account_request, parse_profile_update
from ..utils import int_value, json_body, today_kst
from . import bp


@bp.get("/me")
def get_me():
    return jsonify(serializers.user_me(auth_service.current_user()))


@bp.delete("/me")
@limits.password_failures()
def delete_me():
    user = auth_service.current_user()
    password = parse_delete_account_request(json_body())
    if not auth_service.password_matches(user, password):
        # 401이 아니라 400으로 준다. 프론트는 401을 받으면 토큰을 지우고 로그인 화면으로 보내는데,
        # 비밀번호를 잘못 친 것만으로 로그아웃되면 안 되기 때문이다
        raise invalid("비밀번호가 올바르지 않습니다.")
    auth_service.delete_user(user)
    return jsonify(deleted=True)


@bp.get("/me/today")
@limits.per_ip("LIMIT_AI")
def get_today():
    user = auth_service.current_user()
    return jsonify(today_service.build_today(user, today_kst(), current_app.config["AI_BATCH_SIZE"]))


@bp.patch("/me")
def update_me():
    user = auth_service.current_user()
    body = json_body()
    changes = parse_profile_update(body, today_kst())
    for key, value in changes.items():
        setattr(user, key, value)
    if changes:
        user.profile_updated_at = datetime.now()
    _apply_chat_consent(user, parse_chat_consent(body))
    db.session.commit()
    return jsonify(serializers.user_me(user))


def _apply_chat_consent(user, consent: bool | None) -> None:
    """대화 내용 저장·활용 동의를 반영한다. 동의는 프로필 값이 아니라서 profile_updated_at을 건드리지 않는다.

    시각은 답이 바뀔 때와 처음 물어봤을 때만 새로 찍는다. 프론트가 프로필을 저장할 때마다
    같은 값을 함께 보내도 '마지막으로 답한 시각'이 밀리지 않게 하려는 것이다.
    """
    if consent is None:
        return
    if consent == user.chat_consent and user.chat_consent_at is not None:
        return
    if user.chat_consent and not consent:
        # 철회하면 대화에서 모아 둔 값도 함께 지운다. 남겨 두면 철회한 뒤에도 추천에 쓰이게 된다.
        # 오늘의 추천 캐시는 input_hash에 keywords가 들어가서 저절로 다시 계산된다
        user.ai_keywords = []
        user.ai_keywords_updated_at = None
        # 저장해 둔 대화도 지운다. 동의 없이 남은 대화 기록이 있으면 철회한 의미가 없다
        chats_service.delete_all(user)
    user.chat_consent = consent
    user.chat_consent_at = datetime.now()


def _policy_or_404(policy_id: str) -> Policy:
    policy = db.session.get(Policy, policy_id)
    if policy is None:
        raise not_found(f"정책을 찾을 수 없습니다: {policy_id}")
    return policy


@bp.get("/me/favorites")
def list_favorites():
    user = auth_service.current_user()
    today = today_kst()
    page = int_value(request.args.get("page"), "page", 1, 1, 10_000)
    size = int_value(request.args.get("size"), "size", current_app.config["DEFAULT_PAGE_SIZE"], 1, 100)

    q = (
        select(Policy, UserFavorite.created_at)
        .join(UserFavorite, UserFavorite.policy_id == Policy.policy_id)
        .where(UserFavorite.user_id == user.id)
    )
    total = db.session.scalar(select(func.count()).select_from(q.subquery()))
    rows = db.session.execute(
        q.order_by(UserFavorite.created_at.desc(), Policy.policy_id.desc())
        .offset((page - 1) * size)
        .limit(size)
    ).all()
    # 마감된 정책도 빼지 않는다. 저장해 둔 게 조용히 사라지면 혼란스럽다 (apply_status가 closed로 온다)
    return jsonify(
        total=total,
        page=page,
        size=size,
        results=[serializers.favorite_item(p, today, created_at) for p, created_at in rows],
    )


@bp.put("/me/favorites/<policy_id>")
def add_favorite(policy_id: str):
    user = auth_service.current_user()
    _policy_or_404(policy_id)
    # 이미 저장돼 있어도 에러로 보지 않는다. 여러 번 불러도 결과가 같아야 한다
    if db.session.get(UserFavorite, (user.id, policy_id)) is None:
        db.session.add(UserFavorite(user_id=user.id, policy_id=policy_id))
        db.session.commit()
    return jsonify(policy_id=policy_id, favorited=True)


@bp.delete("/me/favorites/<policy_id>")
def remove_favorite(policy_id: str):
    user = auth_service.current_user()
    _policy_or_404(policy_id)
    row = db.session.get(UserFavorite, (user.id, policy_id))
    if row is not None:
        db.session.delete(row)
        db.session.commit()
    return jsonify(policy_id=policy_id, favorited=False)


# ---------- 챗봇 대화 기록 ----------
# 동의(chat_consent)한 회원의 대화만 쌓인다. 동의하지 않았으면 목록이 늘 비어 있고,
# 그 상태로도 챗봇은 그대로 동작한다. 동의를 철회하면 쌓였던 대화도 함께 지워진다.


@bp.get("/me/chats")
def list_chats():
    return jsonify(chats_service.list_sessions(auth_service.current_user()))


@bp.get("/me/chats/<int:session_id>")
def read_chat(session_id):
    return jsonify(chats_service.read_session(auth_service.current_user(), session_id))


@bp.delete("/me/chats/<int:session_id>")
def delete_chat(session_id):
    chats_service.delete_session(auth_service.current_user(), session_id)
    return jsonify(deleted=True)
