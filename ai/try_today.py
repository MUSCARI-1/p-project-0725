# '이번 주 추천 정책' 시제품 시연입니다 (실행: python -m ai.try_today). 백엔드·프론트 코드는 바꾸지 않고, 백엔드 DB와 함수를 읽기만 합니다
from __future__ import annotations  # 타입 표시를 최신 문법으로 쓰기 위한 코드입니다

import json  # policies.raw(JSON 글)를 읽기 위한 모듈입니다
import sys  # 백엔드 폴더를 import 경로에 넣기 위한 모듈입니다
import time  # 단계별로 걸린 시간을 재기 위한 모듈입니다
from datetime import date, datetime, timedelta, timezone  # 날짜 계산을 위한 도구입니다

from sqlalchemy import create_engine, text  # 백엔드 함수를 못 쓸 때 직접 SQL로 읽기 위한 도구입니다

import ai  # 백엔드와 똑같이 'import ai'로 AI 함수를 씁니다 (키가 없으면 가짜 함수)

from . import settings, usage  # DB 주소, 호출 수 세기 기능을 가져옵니다

CHAT = ["월세가 너무 부담돼요", "보증금 대출도 있나요?", "은평구 살아요"]  # 예시: 사용자가 챗봇에 한 말 (오래된 것 → 최근)
BODY = {"birth_date": "1999-05-12", "region_code": "11380", "region_name": "서울특별시 은평구"}  # 예시 프로필 (만 27세, 서울 은평구) = 추천 요청 바디 모양
TOP = 10  # 자격 판단할 상위 정책 수입니다 (백엔드 한 페이지와 같음)
NEW_DAYS = 7  # '이번 주 새 정책'으로 볼 기간(일)입니다
KST = timezone(timedelta(hours=9))  # 한국 시간입니다 (백엔드 today_kst와 같음)


class Step:  # 단계마다 걸린 시간과 AI 호출 수를 재는 도구입니다
    def __init__(self, title: str) -> None:  # 단계 이름을 받습니다
        self.title = title  # 단계 이름

    def __enter__(self):  # 단계 시작
        print(f"\n[{self.title}]")  # 제목을 출력하고
        self.t, self.before = time.time(), usage.COUNTS.copy()  # 시작 시각과 지금까지의 호출 수를 적어 둡니다
        return self  # with 문에서 쓸 수 있게 돌려줍니다

    def __exit__(self, *exc) -> None:  # 단계 끝
        calls = usage.COUNTS - self.before  # 이 단계에서 늘어난 호출 수 (용도별)
        detail = ", ".join(f"{k} {v}" for k, v in calls.items()) or "없음"  # 예: '조건 뽑기 1'
        print(f"  ⏱ {time.time() - self.t:.1f}초 | AI 호출 {sum(calls.values())}번 ({detail})")  # 시간과 호출 수를 출력합니다


def load_backend():  # 백엔드 코드를 가져옵니다 (실패하면 None → SQL로 대신)
    try:  # 가져오기를 시도해서
        sys.path.insert(0, str(settings.ROOT_DIR / "backend"))  # backend 폴더를 import 경로에 넣고
        from app import create_app  # 백엔드 Flask 앱을 만드는 함수 (데이터 수집은 run.py에서만 하므로 여기선 안 함)
        from app.services import recommend, rules, serializers, validators  # 후보 거르기·규칙 판단·AI 입력 만들기·요청 검사

        return create_app(), recommend, rules, serializers, validators  # 필요한 것들을 돌려줍니다
    except Exception as e:  # 백엔드 패키지가 없거나 오류가 나면
        print(f"  백엔드 코드를 쓸 수 없어 간단한 SQL로 거릅니다: {type(e).__name__}: {e}")  # 이유를 알려 주고
        return None  # 없음


def candidates_backend(backend, profile: dict, today: date) -> tuple[list[str], dict]:  # 백엔드 추천과 같은 방법으로 후보를 거릅니다
    _, recommend, rules, _, _ = backend  # 필요한 모듈
    ids, checks = [], {}  # 후보 번호, 번호별 규칙 판단
    region_matched = True if profile.get("region_code") else None  # 백엔드 recommend()와 같은 값
    for row in recommend._candidate_rows(profile, today):  # 나이·지역·관심 분야·마감으로 DB에서 거른 정책마다
        reasons = rules.check_conditions(profile, row, region_matched)  # 결혼·취업·학력·소득 코드를 비교하고
        if not rules.has_unmet(reasons):  # 안 맞는 조건이 없으면
            ids.append(row.policy_id)  # 후보에 넣습니다
            checks[row.policy_id] = reasons  # 규칙 판단도 기억합니다 (자격 판단에 같이 넘김)
    return ids, checks  # 마감 임박 순서입니다


def candidates_sql(profile: dict, today: date) -> tuple[list[str], dict]:  # 백엔드 코드를 못 쓸 때: 나이·지역·마감만 간단히 거릅니다
    sql = text("""
        SELECT p.policy_id FROM policies p
        WHERE (p.min_age IS NULL OR p.min_age <= :age) AND (p.max_age IS NULL OR p.max_age >= :age)
          AND p.apply_period_code != '0057003' AND NOT (p.apply_end IS NOT NULL AND p.apply_end < :today)
          AND p.policy_id IN (SELECT policy_id FROM policy_regions WHERE region_code IN (:code, :sido))
        ORDER BY p.apply_end IS NULL, p.apply_end, p.policy_id DESC""")  # 나이, 마감(0057003=마감), 지역(구·시도 전체) 조건입니다
    code = profile["region_code"]  # 지역 코드
    with create_engine(settings.DATABASE_URL).connect() as conn:  # DB에 접속해서
        rows = conn.execute(sql, {"age": profile["age"], "today": today.isoformat(), "code": code, "sido": code[:2] + "000"})  # 거릅니다
        return [r.policy_id for r in rows], {}  # 규칙 판단은 없음


def new_policies(base: date, candidate_ids: set[str]) -> None:  # '이번 주 새 정책': 최초 등록일(raw.frstRegDt)이 base 포함 최근 7일인 정책을 출력합니다
    start = base - timedelta(days=NEW_DAYS - 1)  # 7일 전 (base 포함 7일)
    found = []  # (등록일, 정책 번호, 이름)
    with create_engine(settings.DATABASE_URL).connect() as conn:  # DB에 접속해서
        for pid, name, raw in conn.execute(text("SELECT policy_id, name, raw FROM policies")):  # 정책마다
            reg = (json.loads(raw) if isinstance(raw, str) else raw or {}).get("frstRegDt") or ""  # 최초 등록일 (예: '2026-11-23 17:19:32')
            if reg and start.isoformat() <= reg[:10] <= base.isoformat():  # 기간 안이면
                found.append((reg[:10], pid, name))  # 모읍니다
    mine = sorted([f for f in found if f[1] in candidate_ids], reverse=True)  # 그중 이 사용자 후보(나이·지역·마감 통과)에 드는 것 (최근 등록 순)
    print(f"  기준일 {base} ({start} ~ {base}): 새 정책 {len(found)}개, 이 사용자 후보에 드는 것 {len(mine)}개")  # 개수
    for reg, _, name in mine[:10]:  # 최대 10개만
        print(f"    - {reg} {name}")  # 등록일과 이름


def main() -> None:  # 시연 전체입니다
    today = datetime.now(KST).date()  # 오늘 (한국 시간)
    print(f"오늘 {today} | 키 {'있음 (실제 AI)' if settings.GEMINI_API_KEY else '없음 (가짜 함수)'} | 챗봇에 한 말 {CHAT}")  # 시연 조건

    with Step("1. 챗봇 대화 → 관심 단어 (keywords_from_chat)"):  # 1단계
        words = ai.keywords_from_chat(CHAT)  # 사용자가 챗봇에 한 말에서 단어를 뽑습니다
        print(f"  users.ai_keywords에 저장할 값: {json.dumps(words, ensure_ascii=False)}")  # 저장할 모양 그대로 출력

    with Step("2. 후보 거르기 (나이·지역·마감)"):  # 2단계
        backend = load_backend()  # 백엔드 코드를 가져와 보고
        if backend:  # 쓸 수 있으면
            app, _, _, serializers, validators = backend  # 필요한 것
            ctx = app.app_context()  # 백엔드 DB를 쓰려면 앱 안에서 실행해야 합니다
            ctx.push()  # 앱 안으로 들어갑니다 (끝까지 유지)
            profile = validators.parse_recommend_request({**BODY, "message": " ".join(words)}, today, 10, 30)  # 백엔드와 같은 방법으로 요청을 검사해 profile을 만듭니다
            ids, checks = candidates_backend(backend, profile, today)  # 백엔드 추천과 같은 방법으로 거릅니다
            print("  방법: 백엔드 코드 사용 (recommend._candidate_rows + rules.check_conditions, 실제 /api/recommend와 같음)")  # 어느 쪽을 썼는지
        else:  # 못 쓰면
            profile = {**BODY, "age": 27, "categories": [], "message": " ".join(words)}  # 간단한 profile
            ids, checks = candidates_sql(profile, today)  # SQL로 거릅니다
            print("  방법: 간단한 SQL (나이·지역·마감만, 결혼·취업·학력·소득 코드 비교는 안 함)")  # 어느 쪽을 썼는지
        print(f"  만 {profile['age']}세, {profile['region_name']} → 후보 {len(ids)}개")  # 후보 수

    with Step(f"3. 관심 단어로 정렬 (rank_policies, message=\"{profile['message']}\")"):  # 3단계
        ranked = ai.rank_policies({"message": profile["message"]}, ids)  # 저장된 단어를 공백으로 이은 글로 정렬합니다 (단어가 없으면 마감 임박 순서 그대로)
        top = ranked[:TOP]  # 상위 10개

    with Step(f"4. 상위 {TOP}개 자격 판단 (judge_policies)"):  # 4단계
        if backend:  # 백엔드와 똑같은 입력을 만듭니다
            from app.extensions import db  # 백엔드 DB 연결
            from app.models import Policy  # 정책 표

            rows = {p.policy_id: p for p in db.session.scalars(db.select(Policy).where(Policy.policy_id.in_(top)))}  # 상위 10개를 읽고
            inputs = [{**serializers.policy_for_ai(rows[i]), "rule_checks": checks[i]} for i in top if i in rows]  # 백엔드가 AI에 넘기는 모양 그대로
        else:  # 백엔드 없이
            from .vector_store import load_by_ids  # AI 폴더의 정책 읽기 함수
            inputs = [{**p, "rule_checks": [], "documents": []} for p in load_by_ids(top)]  # 규칙 판단 없이
        judged = {j["policy_id"]: j for j in ai.judge_policies(profile, inputs)}  # 자격을 판단합니다
        mark = {"eligible": "✅ 신청 가능", "check_needed": "🟡 확인 필요", "ineligible": "❌ 신청 불가"}  # 화면 표시
        for n, p in enumerate(inputs, 1):  # 순위대로
            j = judged.get(p["policy_id"], {})  # 판단 결과
            print(f"  {n:2}. {mark.get(j.get('eligibility'), '?')} | {p['name']}")  # 순위, 판단, 이름
            for r in j.get("reasons", []):  # 이유 중
                if r["result"] != "met":  # 충족이 아닌 것만 (짧게)
                    print(f"        {r['result']} {r['condition']}: {r['detail'][:60]}")  # 출력합니다

    with Step(f"5. 이번 주 새 정책 (raw.frstRegDt, 최근 {NEW_DAYS}일)"):  # 5단계
        with create_engine(settings.DATABASE_URL).connect() as conn:  # DB에서
            latest = max(json.loads(r[0]).get("frstRegDt") or "" for r in conn.execute(text("SELECT raw FROM policies")))  # 가장 최근 최초 등록일을 찾습니다
        db_day = date.fromisoformat(latest[:10])  # DB에서 가장 최근 등록일
        for base in (today, db_day):  # 기준일 두 가지로
            new_policies(base, set(ids))  # 새 정책을 보여 줍니다
        print("  (DB는 11/25에 받은 것이라, 오늘 기준으로는 새 정책이 거의 없을 수 있습니다)")  # 안내

    print(f"\n전체 AI 호출 {sum(usage.COUNTS.values())}번: {dict(usage.COUNTS) or '없음'}")  # 전체 호출 수


if __name__ == "__main__":  # 'python -m ai.try_today'로 실행했을 때만
    main()  # 시연을 돌립니다
