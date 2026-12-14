from __future__ import annotations

import hashlib
import hmac
from datetime import datetime, timedelta, timezone

import jwt
from flask import current_app, request
from sqlalchemy import delete
from werkzeug.security import check_password_hash, generate_password_hash

from ..errors import ApiError, unauthorized
from ..extensions import db
from ..models import DailyRecommendation, User, UserFavorite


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
    payload = {
        "sub": str(user.id),
        "acc": _account_key(user),
        "iat": now,
        "exp": now + timedelta(days=current_app.config["JWT_EXPIRE_DAYS"]),
    }
    return jwt.encode(payload, _secret(), algorithm="HS256")


def _account_key(user: User) -> str:
    # 토큰이 '지금 있는 바로 이 계정'에서 나왔는지 확인하는 값이다. 회원 번호만으로는 안 된다.
    # 탈퇴한 회원 번호를 DB가 다음 가입자에게 다시 줄 수 있어서다 (SQLite는 마지막 번호를 재사용한다).
    # 이메일만 섞으면 같은 이메일로 다시 가입했을 때 옛 토큰이 또 통한다. 그래서 비밀번호 해시를 섞는다.
    # 해시는 가입할 때마다 새 무작위 salt로 만들어져서 매번 달라지고, 비밀번호를 바꾸면 이전 토큰도 모두 끊긴다.
    # 토큰 내용은 누구나 읽을 수 있으므로 해시를 그대로 넣지 않고 서버 키로 HMAC을 만든다
    message = f"{user.id}:{user.email}:{user.password_hash}".encode("utf-8")
    return hmac.new(_secret().encode("utf-8"), message, hashlib.sha256).hexdigest()[:32]


def _user_from_token(token: str) -> User | None:
    try:
        payload = jwt.decode(token, _secret(), algorithms=["HS256"], options={"require": ["sub", "acc", "exp"]})
        user = db.session.get(User, int(payload["sub"]))
    except (jwt.PyJWTError, KeyError, TypeError, ValueError, OverflowError):
        return None
    acc = payload["acc"]
    if user is None or not isinstance(acc, str) or not hmac.compare_digest(acc, _account_key(user)):
        return None
    return user


def _bearer_token() -> str | None:
    scheme, _, token = request.headers.get("Authorization", "").partition(" ")
    return token.strip() if scheme.lower() == "bearer" and token.strip() else None


def optional_user() -> User | None:
    """로그인 없이도 되는 API(추천 등)에서 쓴다. 토큰이 없거나 틀려도 에러 없이 None이다.

    토큰이 만료됐다고 추천까지 막으면 안 되기 때문이다. 회원 전용 API는 current_user()를 쓴다.
    """
    token = _bearer_token()
    if token is None or not current_app.config["JWT_SECRET"]:
        return None
    return _user_from_token(token)


def current_user() -> User:
    """`Authorization: Bearer <토큰>` 헤더의 회원을 돌려준다. 없거나 틀리면 UNAUTHORIZED."""
    token = _bearer_token()
    if token is None:
        raise unauthorized("로그인이 필요합니다. Authorization: Bearer <토큰> 헤더를 보내 주세요.")
    user = _user_from_token(token)
    if user is None:
        raise unauthorized("토큰이 올바르지 않거나 만료됐습니다. 다시 로그인해 주세요.")
    return user


def delete_user(user: User) -> None:
    """회원과 그 회원의 데이터(관심 정책, 저장된 오늘의 추천, 챗봇 대화)를 모두 지운다.

    SQLite는 외래키 CASCADE가 꺼져 있어서 딸린 행을 직접 지운다. 지운 뒤 그 회원의 토큰은 모두 401이 된다.
    """
    from . import chats  # chats가 이 파일을 불러서, 파일 맨 위에서 부르면 서로 꼬인다

    db.session.execute(delete(UserFavorite).where(UserFavorite.user_id == user.id))
    db.session.execute(delete(DailyRecommendation).where(DailyRecommendation.user_id == user.id))
    chats.delete_all(user)
    db.session.delete(user)
    db.session.commit()
