from flask import jsonify

from .. import limits
from ..errors import not_found
from ..extensions import db
from ..models import Policy
from ..services import ai_adapter, chats, serializers
from ..services import auth as auth_service
from ..services.validators import parse_chat_request
from ..utils import json_body
from . import bp


@bp.post("/chat")
@limits.per_ip("LIMIT_CHAT")
def chat():
    req = parse_chat_request(json_body())
    policy = None
    if req["policy_id"]:
        p = db.session.get(Policy, req["policy_id"])
        if p is None:
            raise not_found(f"정책을 찾을 수 없습니다: {req['policy_id']}")
        policy = serializers.policy_for_ai(p)
    result = ai_adapter.answer_question(req["question"], policy, req["history"], req["region_code"])

    # 로그인 없이도 챗봇은 된다. 동의한 회원일 때만 대화를 저장하고 관심 단어를 모은다.
    # 저장은 덤이라 실패해도 답변은 그대로 나간다 (chats.save_turn이 예외를 삼킨다)
    user = auth_service.optional_user()
    session_id = chats.save_turn(user, req["session_id"], req["question"], result["answer"])
    chats.remember_keywords(user, session_id)
    # 저장하지 않은 경우(게스트·미동의)에는 null이다. 프론트는 받은 값을 다음 요청에 그대로 돌려보낸다
    return jsonify({**result, "session_id": session_id})
