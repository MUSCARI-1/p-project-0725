from flask import current_app, jsonify

from .. import limits
from ..services import auth as auth_service
from ..services import recommend as recommend_service
from ..services import today as today_service
from ..services.validators import parse_recommend_request
from ..utils import json_body, today_kst
from . import bp


@bp.post("/recommend")
@limits.per_ip("LIMIT_AI")
def recommend():
    cfg = current_app.config
    today = today_kst()
    profile = parse_recommend_request(json_body(), today, cfg["DEFAULT_PAGE_SIZE"], cfg["MAX_PAGE_SIZE"])
    result = recommend_service.recommend(profile, today, cfg["AI_BATCH_SIZE"])

    # 로그인 없이도 추천은 된다. 토큰이 있으면 AI가 문장에서 뽑은 관심 단어를 저장해 '오늘의 추천'에 쓴다.
    # 응답은 게스트와 똑같다
    user = auth_service.optional_user()
    if user is not None:
        today_service.remember_keywords(user, (result["understood"] or {}).get("keywords"))
    return jsonify(result)
