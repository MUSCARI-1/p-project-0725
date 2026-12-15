from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import and_, not_, or_

from ..models import Policy, User
from . import codes, regions, transform


def apply_status(p: Policy, today: date) -> str:
    if p.apply_period_code == codes.APPLY_ALWAYS:
        return "always"
    if p.apply_period_code == codes.APPLY_CLOSED:
        return "closed"
    if p.apply_end and p.apply_end < today:
        return "closed"
    # TODO: 신청 시작 전 정책도 지금은 open으로 표시한다
    return "open"


def not_closed_clause(today: date):
    return and_(
        Policy.apply_period_code != codes.APPLY_CLOSED,
        not_(and_(Policy.apply_end.is_not(None), Policy.apply_end < today)),
    )


def closed_clause(today: date):
    return or_(
        Policy.apply_period_code == codes.APPLY_CLOSED,
        and_(Policy.apply_end.is_not(None), Policy.apply_end < today),
    )


def days_left(p: Policy, today: date) -> int | None:
    # 상시 모집이거나 종료일이 없으면 셀 수 없다. 이미 지났으면 음수다 (사흘 전 마감이면 -3)
    if p.apply_period_code == codes.APPLY_ALWAYS or p.apply_end is None:
        return None
    return (p.apply_end - today).days


def apply_period(p: Policy) -> str:
    if p.apply_period_code == codes.APPLY_ALWAYS:
        return "상시"
    if p.apply_start or p.apply_end:
        start = p.apply_start.isoformat() if p.apply_start else ""
        end = p.apply_end.isoformat() if p.apply_end else ""
        return f"{start} ~ {end}"
    return ""


def policy_summary(p: Policy, today: date) -> dict:
    return {
        "policy_id": p.policy_id,
        "name": p.name,
        "category": p.category,
        "sub_category": p.sub_category,
        "summary": p.summary,
        "support": p.support,
        "operating_org": p.operating_org,
        "apply_status": apply_status(p, today),
        "apply_period": apply_period(p),
        "days_left": days_left(p, today),
        "apply_url": p.apply_url,
        "ref_url": p.ref_url,
        "registered_at": p.first_registered_at.isoformat() if p.first_registered_at else None,
    }


def policy_detail(p: Policy, today: date, region_codes: list[str], categories: list[str]) -> dict:
    return {
        **policy_summary(p, today),
        "categories": categories,
        "keywords": [k.strip() for k in p.keywords.split(",") if k.strip()],
        "documents": transform.split_documents(p.documents_text),
        "documents_text": p.documents_text,
        "apply_method": p.apply_method,
        "screening_method": p.screening_method,
        "ref_url2": p.ref_url2,
        "conditions": {
            "min_age": p.min_age,
            "max_age": p.max_age,
            "region_codes": region_codes,
            "marital": codes.MARITAL_LABELS.get(p.marital_code, ""),
            "job": [codes.JOB_LABELS.get(c, c) for c in transform.split_codes(p.job_codes)],
            "education": [codes.SCHOOL_LABELS.get(c, c) for c in transform.split_codes(p.school_codes)],
            "income_min": p.income_min,
            "income_max": p.income_max,
            "income_text": p.income_text,
            "extra_qualification": p.extra_qualification,
            "excluded_targets": p.excluded_targets,
        },
        "etc": p.etc,
        "supervising_org": p.supervising_org,
        "updated_at": p.source_updated_at.isoformat() if p.source_updated_at else None,
    }


def user_public(u: User) -> dict:
    return {"id": u.id, "email": u.email, "nickname": u.nickname}


def user_me(u: User) -> dict:
    return {
        **user_public(u),
        # profile은 POST /api/recommend 요청 바디와 같은 모양이다.
        # 그대로 펼친 뒤 message·page·size만 붙이면 추천 요청이 된다
        "profile": {
            "birth_date": u.birth_date.isoformat() if u.birth_date else None,
            "region_code": u.region_code,
            "region_name": regions.name_of(u.region_code) if u.region_code else None,
            "marital_status": u.marital_status,
            "job_status": u.job_status,
            "education": u.education,
            "annual_income": u.annual_income,
            "income_is_estimated": bool(u.income_is_estimated),
            "household_size": u.household_size,
            "categories": u.categories or [],
        },
        # AI가 뽑은 값이라 profile 바깥에 둔다. 추천 요청 바디에 넣어 보내는 값이 아니다
        "ai_keywords": u.ai_keywords or [],
        "ai_keywords_updated_at": u.ai_keywords_updated_at.isoformat() if u.ai_keywords_updated_at else None,
        # 대화 내용 저장·활용 동의다. 추천 요청에 넣어 보내는 값이 아니라서 profile 바깥에 둔다.
        # chat_consent_at이 None이면 아직 물어본 적이 없다는 뜻이고, 화면은 그때만 동의를 묻는다.
        # false면서 시각이 있으면 거절한 것이므로 다시 묻지 않는다
        "chat_consent": bool(u.chat_consent),
        "chat_consent_at": u.chat_consent_at.isoformat() if u.chat_consent_at else None,
    }


def favorite_item(p: Policy, today: date, favorited_at: datetime) -> dict:
    return {**policy_summary(p, today), "favorited_at": favorited_at.isoformat()}


def policy_for_ai(p: Policy) -> dict:
    return {
        "policy_id": p.policy_id,
        "name": p.name,
        "category": p.category,
        "sub_category": p.sub_category,
        "summary": p.summary,
        "support": p.support,
        "min_age": p.min_age,
        "max_age": p.max_age,
        "income_text": p.income_text,
        "extra_qualification": p.extra_qualification,
        "excluded_targets": p.excluded_targets,
        "documents_text": p.documents_text,
        "documents": transform.split_documents(p.documents_text),
        "apply_method": p.apply_method,
        "screening_method": p.screening_method,
        "etc": p.etc,
        "ref_url": p.ref_url,
        "apply_url": p.apply_url,
        "apply_period_code": p.apply_period_code,
        "apply_start": p.apply_start.isoformat() if p.apply_start else None,
        "apply_end": p.apply_end.isoformat() if p.apply_end else None,
        "supervising_org": p.supervising_org,
        "operating_org": p.operating_org,
    }
