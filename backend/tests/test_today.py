from datetime import datetime, timedelta

import ai
import pytest
from conftest import ITEMS

from app import cli
from app.extensions import db
from app.models import DailyRecommendation, User

PROFILE = {"birth_date": "1999-05-12", "region_code": "11380", "marital_status": "single", "job_status": "unemployed"}


@pytest.fixture()
def auth(client):
    token = client.post("/api/auth/signup", json={"email": "a@example.com", "password": "secret1234"}).get_json()["token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def consented(client, auth):
    """대화 내용 저장·활용에 동의한 회원. 동의해야 관심 단어를 남긴다."""
    client.patch("/api/me", json={"chat_consent": True}, headers=auth)
    return auth


@pytest.fixture()
def keywords_ai(monkeypatch):
    """AI가 상황 문장에서 관심 단어를 뽑았다고 치는 가짜 함수 (Gemini 키가 없으면 원래 빈 결과다)."""
    monkeypatch.setattr(ai, "understand_message", lambda m: {"keywords": ["월세", "주거비"]})


def me(client, auth):
    return client.get("/api/me", headers=auth).get_json()


# ---------- 1. 추천할 때 관심 단어 저장 ----------

def test_recommend_saves_keywords_for_member(client, user, consented, keywords_ai):
    assert client.post("/api/recommend", json=user, headers=consented).status_code == 200
    body = me(client, consented)
    assert body["ai_keywords"] == ["월세", "주거비"]
    assert body["ai_keywords_updated_at"] is not None


def test_recommend_guest_and_bad_token_still_work(client, user, auth, keywords_ai):
    guest = client.post("/api/recommend", json=user)
    bad = client.post("/api/recommend", json=user, headers={"Authorization": "Bearer 엉터리"})
    member = client.post("/api/recommend", json=user, headers=auth)
    # 토큰이 틀려도 추천은 막지 않는다. 회원과 게스트의 응답 모양도 같다
    assert guest.status_code == bad.status_code == member.status_code == 200
    assert guest.get_json() == member.get_json()


def test_empty_keywords_keep_previous(client, user, consented, keywords_ai, monkeypatch):
    client.post("/api/recommend", json=user, headers=consented)
    monkeypatch.setattr(ai, "understand_message", lambda m: {})  # AI가 아무것도 못 뽑음
    client.post("/api/recommend", json=user, headers=consented)
    assert me(client, consented)["ai_keywords"] == ["월세", "주거비"]


def test_keywords_need_consent(client, user, auth, keywords_ai):
    # 동의하지 않은 회원에게는 관심 단어를 남기지 않는다. 추천 자체는 그대로 된다
    assert client.post("/api/recommend", json=user, headers=auth).status_code == 200
    body = me(client, auth)
    assert body["ai_keywords"] == []
    assert body["ai_keywords_updated_at"] is None


def test_withdrawing_consent_clears_keywords(client, user, consented, keywords_ai):
    client.post("/api/recommend", json=user, headers=consented)
    assert me(client, consented)["ai_keywords"] == ["월세", "주거비"]

    client.patch("/api/me", json={"chat_consent": False}, headers=consented)
    body = me(client, consented)
    # 철회하면 모아 둔 단어도 지운다. 남겨 두면 철회한 뒤에도 추천에 쓰인다
    assert body["ai_keywords"] == []
    assert body["ai_keywords_updated_at"] is None
    # 철회한 뒤에는 다시 모으지도 않는다
    client.post("/api/recommend", json=user, headers=consented)
    assert me(client, consented)["ai_keywords"] == []


# ---------- 2. GET /api/me/today ----------

def test_today_requires_login(client):
    assert client.get("/api/me/today").status_code == 401


def test_today_profile_needed(client, auth):
    body = client.get("/api/me/today", headers=auth).get_json()
    assert body["status"] == "profile_needed"
    assert body["picks"] == []


def test_today_by_profile(client, auth):
    client.patch("/api/me", json=PROFILE, headers=auth)
    body = client.get("/api/me/today", headers=auth).get_json()
    assert body["status"] == "ok"
    assert body["basis"]["type"] == "profile"  # 관심 단어가 없으면 '내 조건 기준'
    assert {p["policy_id"] for p in body["picks"]} == {"P1", "P8"}  # 추천과 같은 규칙 판정
    assert all(p["eligibility"] != "ineligible" for p in body["picks"])
    # 카드 모양은 추천 결과와 같아서 프론트가 같은 컴포넌트를 쓴다
    assert set(body["picks"][0]) >= {"policy_id", "name", "eligibility", "reasons", "days_left", "apply_url"}
    # P1은 3일 전 등록, 은평 → 새 정책. P2도 최근 등록이지만 지역이 달라 빠진다
    assert [p["policy_id"] for p in body["new_for_me"]["results"]] == ["P1"]


def test_today_uses_fresh_keywords_for_ranking(client, user, consented, keywords_ai, monkeypatch):
    client.patch("/api/me", json=PROFILE, headers=consented)
    client.post("/api/recommend", json=user, headers=consented)  # 관심 단어 저장
    seen = []
    monkeypatch.setattr(ai, "rank_policies", lambda profile, ids: seen.append(profile["message"]) or list(ids))
    body = client.get("/api/me/today", headers=consented).get_json()
    assert seen == ["월세 주거비"]  # 관심 단어를 상황 문장 자리에 넣어 정렬한다
    assert body["basis"]["type"] == "keywords"
    assert body["basis"]["text"] == "최근 관심 '월세·주거비' 기준"


def test_today_works_without_consent(client, user, auth, keywords_ai):
    # 동의하지 않아도 오늘의 추천은 그대로 나온다. 재료가 프로필뿐이라 근거 문구만 달라진다.
    # 동의를 안 하면 빈 화면이 되는 설계는 '동의 안 하면 서비스 안 줌'이 되어서,
    # 동의를 받으려는 본래 취지와 어긋난다
    client.patch("/api/me", json=PROFILE, headers=auth)
    client.post("/api/recommend", json=user, headers=auth)
    body = client.get("/api/me/today", headers=auth).get_json()
    assert body["status"] == "ok"
    assert len(body["picks"]) > 0
    assert body["basis"]["type"] == "profile"
    assert body["basis"]["text"] == "내 조건 기준"


def test_today_ignores_old_keywords(app, client, auth):
    client.patch("/api/me", json=PROFILE, headers=auth)
    u = db.session.scalar(db.select(User))
    u.ai_keywords, u.ai_keywords_updated_at = ["월세"], datetime.now() - timedelta(days=15)
    db.session.commit()
    assert client.get("/api/me/today", headers=auth).get_json()["basis"]["type"] == "profile"


def test_today_cached_until_profile_changes(client, auth, monkeypatch):
    client.patch("/api/me", json=PROFILE, headers=auth)
    calls = []
    original = ai.judge_policies
    monkeypatch.setattr(ai, "judge_policies", lambda p, ps: calls.append(1) or original(p, ps))

    first = client.get("/api/me/today", headers=auth).get_json()
    second = client.get("/api/me/today", headers=auth).get_json()
    assert (first["cached"], second["cached"]) == (False, True)
    assert len(calls) == 1  # 두 번째는 AI를 부르지 않는다
    assert {k: v for k, v in first.items() if k != "cached"} == {k: v for k, v in second.items() if k != "cached"}

    client.patch("/api/me", json={"job_status": "employed"}, headers=auth)  # 프로필이 바뀌면 다시 계산
    assert client.get("/api/me/today", headers=auth).get_json()["cached"] is False


def test_today_not_cached_when_ai_fails(client, auth, monkeypatch):
    client.patch("/api/me", json=PROFILE, headers=auth)

    def boom(*a, **k):
        raise RuntimeError("Gemini 장애")

    monkeypatch.setattr(ai, "judge_policies", boom)
    assert client.get("/api/me/today", headers=auth).get_json()["status"] == "ok"  # 규칙 기반으로라도 응답
    assert db.session.get(DailyRecommendation, 1) is None  # 임시 결과는 하루 동안 저장하지 않는다


class FakeClient:
    def __init__(self, *args):
        pass

    def iter_pages(self, size, max_pages=None):
        yield 1, ITEMS, len(ITEMS)


def test_sync_clears_today_cache(client, auth, monkeypatch):
    client.patch("/api/me", json=PROFILE, headers=auth)
    client.get("/api/me/today", headers=auth)
    assert db.session.scalar(db.select(db.func.count()).select_from(DailyRecommendation)) == 1
    monkeypatch.setattr(cli, "YouthCenterClient", FakeClient)
    cli.sync_all(lambda m: None)
    assert db.session.scalar(db.select(db.func.count()).select_from(DailyRecommendation)) == 0
