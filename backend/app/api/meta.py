from flask import jsonify
from sqlalchemy import func, select, text

from ..extensions import db
from ..models import Policy, PolicyCategory
from ..services import codes, serializers
from ..utils import today_kst
from . import bp


@bp.get("/health")
def health():
    try:
        db.session.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False
    return jsonify(status="ok" if db_ok else "degraded", db=db_ok), (200 if db_ok else 503)


@bp.get("/meta")
def meta():
    today = today_kst()
    count, last_synced = db.session.execute(select(func.count(Policy.policy_id), func.max(Policy.synced_at))).one()
    # 분야를 고르면 보게 될 목록과 숫자가 맞아야 하므로, GET /api/policies 기본값대로 마감을 뺀다
    counts = dict(
        db.session.execute(
            select(PolicyCategory.category, func.count())
            .join(Policy, Policy.policy_id == PolicyCategory.policy_id)
            .where(serializers.not_closed_clause(today))
            .group_by(PolicyCategory.category)
        ).all()
    )
    return jsonify(
        enums=codes.REQUEST_ENUMS,
        policy_count=count,
        category_counts={c: counts.get(c, 0) for c in codes.CATEGORIES},
        last_synced_at=last_synced.isoformat() if last_synced else None,
    )
