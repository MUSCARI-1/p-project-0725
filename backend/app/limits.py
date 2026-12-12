"""API별 요청 횟수 제한. 횟수는 config의 LIMIT_* 값으로 정한다 (테스트에서 줄여 쓸 수 있게).

넘으면 429 TOO_MANY_REQUESTS와 Retry-After 헤더(몇 초 뒤에 다시 될지)를 준다.
"""
from flask import current_app, request
from flask_limiter.util import get_remote_address

from .extensions import limiter


def _config(key: str):
    return lambda: current_app.config[key]


def _ip_and_email() -> str:
    # 계정만으로 세면 남이 일부러 틀려서 진짜 주인이 로그인 못 하게 막을 수 있다. 그래서 IP와 묶어서 센다
    body = request.get_json(silent=True)
    email = body.get("email") if isinstance(body, dict) else None
    email = email.strip().lower()[:255] if isinstance(email, str) else ""
    return f"{get_remote_address()}|{email}"


def per_ip(key: str):
    return limiter.limit(_config(key))


def login_failures():
    # 틀린 시도(401)만 센다. 다 쓰면 맞는 비밀번호를 보내도 시간이 지날 때까지 429다
    return limiter.limit(
        _config("LIMIT_LOGIN_FAIL"), key_func=_ip_and_email, deduct_when=lambda resp: resp.status_code == 401
    )


def password_failures():
    # 탈퇴 API는 비밀번호가 틀리면 400을 준다 (401이면 프론트가 로그아웃시켜서)
    return limiter.limit(_config("LIMIT_PASSWORD_FAIL"), deduct_when=lambda resp: resp.status_code == 400)
