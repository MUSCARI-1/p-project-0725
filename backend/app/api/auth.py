from flask import jsonify
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from .. import limits
from ..errors import email_taken, unauthorized
from ..extensions import db
from ..models import User
from ..services import auth as auth_service
from ..services import serializers
from ..services.validators import parse_login_request, parse_signup_request
from ..utils import json_body
from . import bp


@bp.post("/auth/signup")
@limits.per_ip("LIMIT_SIGNUP")
def signup():
    req = parse_signup_request(json_body())
    if db.session.scalar(select(User).where(User.email == req["email"])) is not None:
        raise email_taken("이미 가입된 이메일입니다.")
    user = User(
        email=req["email"],
        password_hash=auth_service.hash_password(req["password"]),
        nickname=req["nickname"],
    )
    db.session.add(user)
    try:
        db.session.commit()
    except IntegrityError:
        # 같은 이메일로 동시에 요청이 오면 위 조회를 둘 다 통과할 수 있다. DB의 unique가 최종 방어선이다
        db.session.rollback()
        raise email_taken("이미 가입된 이메일입니다.")
    # 가입하면 바로 로그인된 상태가 되도록 토큰까지 같이 준다 (로그인 화면으로 다시 보내지 않게)
    return jsonify(token=auth_service.create_token(user), user=serializers.user_public(user)), 201


@bp.post("/auth/login")
@limits.per_ip("LIMIT_LOGIN")
@limits.login_failures()
def login():
    req = parse_login_request(json_body())
    user = db.session.scalar(select(User).where(User.email == req["email"]))
    if user is None or not auth_service.password_matches(user, req["password"]):
        # 가입 여부가 새어 나가지 않게 둘을 구분해서 알려주지 않는다
        raise unauthorized("이메일 또는 비밀번호가 올바르지 않습니다.")
    return jsonify(token=auth_service.create_token(user), user=serializers.user_public(user))
