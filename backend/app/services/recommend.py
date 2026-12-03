from __future__ import annotations

from datetime import date

from sqlalchemy import or_, select

from ..extensions import db
from ..models import Policy, PolicyCategory, PolicyRegion
from . import ai_adapter, regions, rules, serializers


def _candidate_rows(profile: dict, today: date):
    age = profile["age"]
    q = select(
        Policy.policy_id,
        Policy.name,
        Policy.supervising_org,
        Policy.min_age,
        Policy.max_age,
        Policy.marital_code,
        Policy.job_codes,
        Policy.school_codes,
        Policy.income_cond_code,
        Policy.income_min,
        Policy.income_max,
        Policy.income_text,
    ).where(
        serializers.not_closed_clause(today),
        or_(Policy.min_age.is_(None), Policy.min_age <= age),
        or_(Policy.max_age.is_(None), Policy.max_age >= age),
    )
    if profile.get("region_code"):
        q = q.where(
            Policy.policy_id.in_(
                select(PolicyRegion.policy_id).where(
                    PolicyRegion.region_code.in_(regions.match_codes(profile["region_code"]))
                )
            )
        )
    if profile.get("categories"):
        q = q.where(
            Policy.policy_id.in_(
                select(PolicyCategory.policy_id).where(PolicyCategory.category.in_(profile["categories"]))
            )
        )
    q = q.order_by(Policy.apply_end.is_(None), Policy.apply_end, Policy.policy_id.desc())
    return db.session.execute(q).all()


def _drop_same_name(ranked_ids: list[str], keys: dict[str, tuple]) -> list[str]:
    # 같은 정책을 번호만 바꿔 다시 등록한 경우가 많다 (예: 광주 정책 다수가 7/22에 재등록됨).
    # 한 사람의 추천 목록에서는 이름과 주관 기관이 모두 같으면 하나만 남긴다. 순위가 높은 쪽을 남긴다.
    # 주관 기관까지 보는 건, 지역을 안 고른 사용자에게 시군마다 다른 '청년월세 지원'이 하나로 합쳐지지 않게 하려는 것이다
    seen: set[tuple] = set()
    out = []
    for pid in ranked_ids:
        key = keys.get(pid)
        if key and key[0] and key in seen:
            continue
        seen.add(key)
        out.append(pid)
    return out


def find_candidates(profile: dict, today: date) -> tuple[list[str], dict[str, list[dict]], dict[str, tuple]]:
    """DB 필터와 규칙 판정을 통과한 후보. 마감 임박 순이다. (후보 번호, 번호별 규칙 판정, 중복 판단용 키)"""
    region_matched = True if profile.get("region_code") else None
    candidate_ids: list[str] = []
    rule_checks: dict[str, list[dict]] = {}
    same_name_keys: dict[str, tuple] = {}
    for row in _candidate_rows(profile, today):
        reasons = rules.check_conditions(profile, row, region_matched)
        if rules.has_unmet(reasons):
            continue
        candidate_ids.append(row.policy_id)
        rule_checks[row.policy_id] = reasons
        same_name_keys[row.policy_id] = (" ".join((row.name or "").split()), (row.supervising_org or "").strip())
    return candidate_ids, rule_checks, same_name_keys


def rank(profile: dict, candidate_ids: list[str], same_name_keys: dict[str, tuple]) -> list[str]:
    return _drop_same_name(ai_adapter.rank_policies(profile, candidate_ids), same_name_keys)


def recommend(profile: dict, today: date, batch_size: int) -> dict:
    candidate_ids, rule_checks, same_name_keys = find_candidates(profile, today)

    page, size = profile["page"], profile["size"]
    # 화면의 '이렇게 이해했어요'용이다. 판정에는 쓰지 않고, 사용자가 보고 직접 고칠 수 있게 돌려만 준다
    understood = ai_adapter.understand_message(profile.get("message", ""))
    ranked = rank(profile, candidate_ids, same_name_keys)
    results = judge(profile, ranked[(page - 1) * size : page * size], rule_checks, today, batch_size)
    # total은 AI 판단 전 후보 수라서 불가로 판단된 정책도 포함된다 (같은 이름은 하나로 센다)
    return {"total": len(ranked), "page": page, "size": size, "understood": understood, "results": results}


def judge(profile: dict, page_ids: list[str], rule_checks: dict[str, list[dict]], today: date, batch_size: int) -> list[dict]:
    """정책들의 자격을 AI로 판단해 추천 결과 카드로 만든다. 불가는 맨 뒤로 보낸다."""
    policies = {p.policy_id: p for p in db.session.scalars(select(Policy).where(Policy.policy_id.in_(page_ids)))}

    results = []
    for i in range(0, len(page_ids), batch_size):
        chunk = [pid for pid in page_ids[i : i + batch_size] if pid in policies]
        ai_input = [{**serializers.policy_for_ai(policies[pid]), "rule_checks": rule_checks[pid]} for pid in chunk]
        judged = ai_adapter.judge_policies(profile, ai_input)
        for pid in chunk:
            j = judged[pid]
            # AI가 불가로 판단한 정책도 이유와 함께 응답에 넣는다. 화면에서는 추천 목록과 분리해서 보여준다
            p = policies[pid]
            results.append(
                {
                    "policy_id": p.policy_id,
                    "name": p.name,
                    "category": p.category,
                    "sub_category": p.sub_category,
                    "summary": p.summary,
                    "support": p.support,
                    "operating_org": p.operating_org,
                    "eligibility": j["eligibility"],
                    "reasons": j["reasons"],
                    "documents": j["documents"],
                    "apply_method": p.apply_method,
                    "apply_status": serializers.apply_status(p, today),
                    "apply_period": serializers.apply_period(p),
                    "days_left": serializers.days_left(p, today),
                    "apply_url": p.apply_url,
                    "ref_url": p.ref_url,
                    "source_text": j["source_text"],
                }
            )

    # 신청 가능·확인 필요를 앞에, 불가를 뒤에 두고 각 그룹 안에서는 추천 순서를 유지한다
    results.sort(key=lambda r: r["eligibility"] == "ineligible")
    return results
