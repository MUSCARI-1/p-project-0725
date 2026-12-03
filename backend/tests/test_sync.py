import ai
from conftest import ITEMS, make_item

from app import cli
from app.extensions import db
from app.models import UserFavorite
from app.services import ai_adapter
from app.services.sync import prune_missing, upsert_policies


def test_prune_removes_favorites(client):
    token = client.post("/api/auth/signup", json={"email": "a@example.com", "password": "secret1234"}).get_json()["token"]
    auth = {"Authorization": f"Bearer {token}"}
    client.put("/api/me/favorites/P1", headers=auth)
    client.put("/api/me/favorites/P2", headers=auth)

    assert prune_missing({it["plcyNo"] for it in ITEMS} - {"P1"}) == 1
    # SQLite는 외래키 CASCADE가 꺼져 있어서, 직접 지우지 않으면 관심 정책 행이 남는다
    assert {f.policy_id for f in db.session.scalars(db.select(UserFavorite))} == {"P2"}
    assert client.get("/api/me/favorites", headers=auth).get_json()["total"] == 1


def test_resync_keeps_favorites(client):
    token = client.post("/api/auth/signup", json={"email": "a@example.com", "password": "secret1234"}).get_json()["token"]
    auth = {"Authorization": f"Bearer {token}"}
    client.put("/api/me/favorites/P1", headers=auth)
    upsert_policies(ITEMS)
    assert client.get("/api/me/favorites", headers=auth).get_json()["total"] == 1


class FakeClient:
    def __init__(self, *args):
        pass

    def iter_pages(self, size, max_pages=None):
        yield 1, ITEMS, len(ITEMS)


def test_sync_refreshes_search_index(app, monkeypatch):
    calls = []
    monkeypatch.setattr(cli, "YouthCenterClient", FakeClient)
    monkeypatch.setattr(ai_adapter, "refresh_search_index", lambda echo: calls.append(1) or 0)

    cli.sync_all(lambda m: None, prune=True, index=True)
    assert calls == [1]
    cli.sync_all(lambda m: None, prune=True)  # 서버 첫 실행 때 자동 수집은 색인을 건드리지 않는다
    assert calls == [1]


def test_search_index_skipped_without_gemini_key(app, monkeypatch):
    monkeypatch.setattr(ai.settings, "GEMINI_API_KEY", "")
    assert ai_adapter.refresh_search_index(lambda m: None) is None


def test_recommend_drops_same_name(client, user):
    # 같은 정책을 번호만 바꿔 다시 등록한 경우(이름·주관 기관 같음): 추천 목록에는 하나만 나온다
    upsert_policies([make_item("P9", plcyNm="테스트 정책 P1")])
    body = client.post("/api/recommend", json=user).get_json()
    assert [r["name"] for r in body["results"]].count("테스트 정책 P1") == 1
    assert body["total"] == 2


def test_recommend_keeps_same_name_from_other_org(client, user):
    # 이름만 같고 주관 기관이 다르면 다른 정책이다 (시군마다 있는 '청년월세 지원' 등)
    upsert_policies([make_item("P9", plcyNm="테스트 정책 P1", sprvsnInstCdNm="서대문구청")])
    body = client.post("/api/recommend", json=user).get_json()
    assert [r["name"] for r in body["results"]].count("테스트 정책 P1") == 2
    assert body["total"] == 3
