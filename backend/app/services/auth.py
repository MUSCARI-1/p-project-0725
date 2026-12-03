from __future__ import annotations

from datetime import datetime, timedelta, timezone

import jwt
from flask import current_app, request
from werkzeug.security import check_password_hash, generate_password_hash

from ..errors import ApiError, unauthorized
from ..extensions import db
from ..models import User


def hash_password(password: str) -> str:
    return generate_password_hash(password)


def password_matches(user: User, password: str) -> bool:
    return check_password_hash(user.password_hash, password)


def _secret() -> str:
    secret = current_app.config["JWT_SECRET"]
    if not secret:
        raise ApiError("INTERNAL_ERROR", "서버에 JWT_SECRET 설정이 없습니다. .env를 확인해 주세요.", 500)
    return secret


def create_token(user: User) -> str:
    now = datetime.now(timezone.utc)
    payload = {"sub": str(user.id), "iat": now, "exp": now + timedelta(days=current_app.config["JWT_EXPIRE_DAYS"])}
    return jwt.encode(payload, _secret(), algorithm="HS256")


def _user_id_from_token(token: str) -> int | None:
    try:
        return int(jwt.decode(token, _secret(), algorithms=["HS256"])["sub"])
    except (jwt.PyJWTError, KeyError, TypeError, ValueError):
        return None


def optional_user() -> User | None:
    """로그인 없이도 되는 API(추천 등)에서 쓴다. 토큰이 없거나 틀려도 에러 없이 None이다.

    토큰이 만료됐다고 추천까지 막으면 안 되기 때문이다. 회원 전용 API는 current_user()를 쓴다.
    """
    scheme, _, token = request.headers.get("Authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not token.strip() or not current_app.config["JWT_SECRET"]:
        return None
    user_id = _user_id_from_token(token.strip())
    return db.session.get(User, user_id) if user_id is not None else None


def current_user() -> User:
    """`Authorization: Bearer <토큰>` 헤더의 회원을 돌려준다. 없거나 틀리면 UNAUTHORIZED."""
    scheme, _, token = request.headers.get("Authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        raise unauthorized("로그인이 필요합니다. Authorization: Bearer <토큰> 헤더를 보내 주세요.")
    user_id = _user_id_from_token(token.strip())
    user = db.session.get(User, user_id) if user_id is not None else None
    if user is None:
        raise unauthorized("토큰이 올바르지 않거나 만료됐습니다. 다시 로그인해 주세요.")
    return user
