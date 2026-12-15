import os

# 테스트는 늘 가짜 AI(ai/stub.py)로 돈다. .env에 Gemini 키가 있는 사람은 이 줄이 없으면
# 테스트가 진짜 Gemini를 불러서, 가짜 AI의 정해진 응답을 기대하는 테스트가 깨지고
# 15초면 끝나던 것이 3분 가까이 걸린다. 무료 한도도 테스트가 갉아먹는다.
# ai/settings.py의 load_dotenv()는 이미 있는 환경변수를 덮어쓰지 않아서 이 값이 이긴다.
# 진짜 AI로 하는 검사는 ai/eval/ 의 스크립트가 따로 맡는다.
# app·ai를 불러오기 전에 두어야 한다. 불러오는 순간 키가 있는지 없는지가 정해진다
os.environ["GEMINI_API_KEY"] = ""

from datetime import datetime, timedelta  # noqa: E402

import pytest  # noqa: E402

from app import create_app  # noqa: E402
from app.config import TestConfig
from app.extensions import db
from app.services.sync import upsert_policies

# 테스트는 끝날 때마다 모든 테이블을 지운다. 실수로 실제 DB 주소를 넣었으면 시작하지 않는다
if os.getenv("TEST_DATABASE_URL") and os.getenv("TEST_DATABASE_URL") == os.getenv("DATABASE_URL"):
    raise RuntimeError("TEST_DATABASE_URL이 DATABASE_URL과 같습니다. 테스트 전용 DB 주소를 넣어 주세요.")


def _ago(days: int) -> str:
    # days 필터는 '오늘 기준 최근 N일'이라서 고정 날짜를 쓰면 시간이 지나며 테스트가 깨진다
    return (datetime.now() - timedelta(days=days)).strftime("%Y-%m-%d %H:%M:%S")


RECENT = _ago(3)
OLD = _ago(200)


def make_item(no, **kw):
    base = {
        "plcyNo": no,
        "plcyNm": f"테스트 정책 {no}",
        "plcyKywdNm": "보조금",
        "plcyExplnCn": "설명",
        "lclsfNm": "주거",
        "mclsfNm": "전월세 및 주거급여 지원",
        "plcySprtCn": "월 20만원 지원",
        "aplyPrdSeCd": "0057002",
        "aplyYmd": "",
        "plcyAplyMthdCn": "온라인 신청",
        "srngMthdCn": "",
        "aplyUrlAddr": "https://example.com/apply",
        "sbmsnDcmntCn": "신청서, 주민등록등본(최근 1개월, 원본)",
        "refUrlAddr1": "https://example.com/ref",
        "refUrlAddr2": "",
        "sprtTrgtMinAge": "19",
        "sprtTrgtMaxAge": "39",
        "sprtTrgtAgeLmtYn": "N",
        "mrgSttsCd": "0055003",
        "earnCndSeCd": "0043001",
        "earnMinAmt": "0",
        "earnMaxAmt": "0",
        "earnEtcCn": "",
        "addAplyQlfcCndCn": "해당 없음",
        "ptcpPrpTrgtCn": "",
        "etcMttrCn": "",
        "zipCd": "11380",
        "jobCd": "0013010",
        "schoolCd": "0049010",
        "plcyMajorCd": "0011009",
        "sbizCd": "0014010",
        "sprvsnInstCdNm": "은평구청",
        "operInstCdNm": "은평구청",
        "frstRegDt": OLD,
        "lastMdfcnDt": "2026-11-23 18:01:02",
    }
    base.update(kw)
    return base


ITEMS = [
    make_item("P1", frstRegDt=RECENT),  # 은평, 주거, 상시, 최근 등록
    make_item("P2", zipCd="44790", aplyPrdSeCd="0057001", aplyYmd="20260101 ~ 20991231",
              earnCndSeCd="0043003", earnEtcCn="청년 5천만원 이하", frstRegDt=RECENT),  # 청양군, 최근 등록
    make_item("P3", aplyPrdSeCd="0057003"),  # 마감
    make_item("P4", lclsfNm="일자리", mclsfNm="취업", jobCd="0013001"),  # 재직자만
    make_item("P5", lclsfNm="교육･직업훈련", sprtTrgtMinAge="40", sprtTrgtMaxAge="49", zipCd="11380,41590"),  # 나이 초과, 화성시 전체
    make_item("P6", aplyPrdSeCd="0057001", aplyYmd="20200101 ~ 20200201"),  # 기간 지남
    make_item("P7", mrgSttsCd="0055001"),  # 기혼만
    make_item("P8", lclsfNm="일자리,교육", aplyPrdSeCd="0057001", aplyYmd="20260101 ~ 20991231",
              addAplyQlfcCndCn="은평구 6개월 이상 거주자", sbmsnDcmntCn="공고문 참조"),
]


@pytest.fixture()
def app():
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        upsert_policies(ITEMS)
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


@pytest.fixture()
def user():
    return {
        "birth_date": "1999-05-12",
        "region_code": "11380",
        "region_name": "서울특별시 은평구",
        "marital_status": "single",
        "job_status": "unemployed",
        "education": "university_enrolled",
        "annual_income": None,
        "household_size": None,
        "categories": [],
        "message": "휴학 중이고 알바하는데 월세가 부담돼요",
        "page": 1,
        "size": 10,
    }
