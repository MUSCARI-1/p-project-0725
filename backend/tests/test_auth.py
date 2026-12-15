import pytest

SIGNUP = {"email": "Jin@Example.com", "password": "secret1234", "nickname": "진서"}


def signup(client, **kw):
    return client.post("/api/auth/signup", json={**SIGNUP, **kw})


@pytest.fixture()
def auth(client):
    """가입하고 Authorization 헤더를 돌려준다."""
    body = signup(client).get_json()
    return {"Authorization": f"Bearer {body['token']}"}


def test_signup_and_login(client):
    resp = signup(client)
    assert resp.status_code == 201
    body = resp.get_json()
    assert body["user"]["email"] == "jin@example.com"  # 대소문자는 소문자로 맞춘다
    assert body["user"]["nickname"] == "진서"
    assert body["token"]
    assert "password" not in str(body)  # 비밀번호나 해시는 응답에 나가지 않는다

    # 같은 이메일은 대문자로 보내도 중복이다
    again = signup(client, email="JIN@EXAMPLE.COM")
    assert again.status_code == 409
    assert again.get_json()["error"] == "EMAIL_TAKEN"

    ok = client.post("/api/auth/login", json={"email": "jin@example.com", "password": "secret1234"})
    assert ok.status_code == 200
    assert ok.get_json()["token"]

    wrong = client.post("/api/auth/login", json={"email": "jin@example.com", "password": "nope12345"})
    assert wrong.status_code == 401
    assert wrong.get_json()["error"] == "UNAUTHORIZED"

    # 없는 계정도 비밀번호 틀린 것과 같은 응답이어야 한다 (가입 여부가 새지 않게)
    missing = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "secret1234"})
    assert missing.status_code == 401
    assert missing.get_json() == wrong.get_json()


def test_signup_invalid(client):
    assert signup(client, email="not-an-email").status_code == 400
    assert signup(client, password="short").status_code == 400
    # 아주 긴 비밀번호는 막는다. 해시 계산에 CPU를 갈아 넣는 요청을 반복하지 못하게
    assert signup(client, password="a" * 200).status_code == 400
    assert client.post("/api/auth/login", json={"email": "jin@example.com", "password": "a" * 200}).status_code == 400


def test_signup_race_falls_back_to_db_unique(client, monkeypatch):
    # 동시 요청이면 중복 조회를 둘 다 통과할 수 있다. 그때도 500이 아니라 409여야 한다
    import app.api.auth as auth_api

    assert signup(client).status_code == 201

    # 중복 조회가 '없음'을 돌려주게 해서 사전 체크를 통과시킨다 (append는 None을 돌려준다)
    looked_up = []
    monkeypatch.setattr(auth_api.db.session, "scalar", lambda *a, **k: looked_up.append(1))
    resp = signup(client)

    assert looked_up, "사전 체크를 안 거쳤다면 이 테스트는 의미가 없다"
    assert resp.status_code == 409  # 사전 체크가 아니라 DB unique가 잡은 것이다
    assert resp.get_json()["error"] == "EMAIL_TAKEN"


def test_me_requires_token(client, auth):
    assert client.get("/api/me").status_code == 401
    assert client.get("/api/me", headers={"Authorization": "Bearer 엉터리"}).status_code == 401
    assert client.get("/api/me", headers={"Authorization": "nonsense"}).status_code == 401
    assert client.get("/api/me", headers=auth).status_code == 200


def test_me_profile_round_trip(client, auth):
    body = client.get("/api/me", headers=auth).get_json()
    # 가입 때는 프로필을 안 받으므로 전부 비어 있다
    assert body["profile"]["birth_date"] is None
    assert body["profile"]["categories"] == []
    assert body["ai_keywords"] == []

    resp = client.patch(
        "/api/me",
        headers=auth,
        json={"birth_date": "1999-05-12", "region_code": "11380", "categories": ["주거"], "annual_income": 2400},
    )
    assert resp.status_code == 200
    profile = resp.get_json()["profile"]
    assert profile["birth_date"] == "1999-05-12"
    assert profile["region_name"] == "서울특별시 은평구"  # 저장하지 않고 코드로 찾아서 준다
    assert profile["categories"] == ["주거"]
    assert profile["annual_income"] == 2400
    assert profile["income_is_estimated"] is False

    # 월 소득으로 입력한 값이면 추정이라는 꼬리표가 프로필에도 남아야 한다
    client.patch("/api/me", headers=auth, json={"annual_income": 3600, "income_is_estimated": True})
    assert client.get("/api/me", headers=auth).get_json()["profile"]["income_is_estimated"] is True

    # 보낸 항목만 바뀐다
    client.patch("/api/me", headers=auth, json={"annual_income": None})
    after = client.get("/api/me", headers=auth).get_json()["profile"]
    assert after["annual_income"] is None
    assert after["birth_date"] == "1999-05-12"

    # 저장한 프로필을 그대로 펼쳐서 추천 요청으로 보낼 수 있어야 한다
    assert client.post("/api/recommend", json={**after, "message": "", "page": 1, "size": 10}).status_code == 200


def test_me_profile_invalid(client, auth):
    assert client.patch("/api/me", headers=auth, json={"region_code": "99999"}).status_code == 400
    assert client.patch("/api/me", headers=auth, json={"job_status": "student"}).status_code == 400
    assert client.patch("/api/me", headers=auth, json={"categories": ["없는분야"]}).status_code == 400
    # 아주 큰 수는 DB 정수 칸을 넘쳐서 500이 났었다
    assert client.patch("/api/me", headers=auth, json={"annual_income": 10**30}).status_code == 400
    assert client.patch("/api/me", headers=auth, json={"household_size": 2**63}).status_code == 400
    assert client.patch("/api/me", headers=auth, json={"annual_income": 1_000_000, "household_size": 20}).status_code == 200
    # ai_keywords는 사용자가 고치는 값이 아니라서 보내도 무시한다
    client.patch("/api/me", headers=auth, json={"ai_keywords": ["월세"]})
    assert client.get("/api/me", headers=auth).get_json()["ai_keywords"] == []


def test_chat_consent_three_states(client, auth):
    # 1) 아직 물어본 적 없음: false이면서 시각이 없다. 화면은 이때만 동의를 묻는다
    body = client.get("/api/me", headers=auth).get_json()
    assert body["chat_consent"] is False
    assert body["chat_consent_at"] is None

    # 2) 거절: false인데 시각이 생긴다. 거절한 사람에게 다시 묻지 않으려면 이 구분이 필요하다
    refused = client.patch("/api/me", headers=auth, json={"chat_consent": False}).get_json()
    assert refused["chat_consent"] is False
    assert refused["chat_consent_at"] is not None

    # 3) 동의
    agreed = client.patch("/api/me", headers=auth, json={"chat_consent": True}).get_json()
    assert agreed["chat_consent"] is True
    assert agreed["chat_consent_at"] is not None


def test_chat_consent_time_is_server_side(client, auth):
    # 동의 시각은 '언제 동의받았는지'를 따질 근거라서 클라이언트가 정하지 못한다
    body = client.patch(
        "/api/me", headers=auth, json={"chat_consent": True, "chat_consent_at": "2000-01-01T00:00:00"}
    ).get_json()
    assert body["chat_consent_at"] is not None
    assert not body["chat_consent_at"].startswith("2000")


def test_chat_consent_same_answer_keeps_time(client, auth):
    first = client.patch("/api/me", headers=auth, json={"chat_consent": True}).get_json()["chat_consent_at"]
    # 프론트가 프로필을 저장할 때마다 같은 값을 함께 보내도 '마지막으로 답한 시각'이 밀리면 안 된다
    again = client.patch("/api/me", headers=auth, json={"chat_consent": True, "birth_date": "1999-05-12"}).get_json()
    assert again["chat_consent_at"] == first


def test_chat_consent_is_not_a_profile_field(client, auth):
    # 동의는 추천 요청에 넣어 보내는 값이 아니라서 profile 바깥에 둔다
    body = client.get("/api/me", headers=auth).get_json()
    assert "chat_consent" not in body["profile"]
    # 프로필을 안 바꾸고 동의만 바꾸면 profile_updated_at도 움직이지 않아야 한다
    client.patch("/api/me", headers=auth, json={"birth_date": "1999-05-12"})
    before = client.get("/api/me", headers=auth).get_json()["profile"]
    client.patch("/api/me", headers=auth, json={"chat_consent": True})
    assert client.get("/api/me", headers=auth).get_json()["profile"] == before


def test_chat_consent_invalid(client, auth):
    assert client.patch("/api/me", headers=auth, json={"chat_consent": "yes"}).status_code == 400
    assert client.patch("/api/me", headers=auth, json={"chat_consent": 1}).status_code == 400
    assert client.patch("/api/me", headers=auth, json={"chat_consent": None}).status_code == 400


def test_favorites(client, auth):
    assert client.get("/api/me/favorites", headers=auth).get_json()["total"] == 0

    assert client.put("/api/me/favorites/P1", headers=auth).get_json() == {"policy_id": "P1", "favorited": True}
    # 여러 번 불러도 결과가 같다
    assert client.put("/api/me/favorites/P1", headers=auth).status_code == 200
    client.put("/api/me/favorites/P3", headers=auth)  # 마감된 정책도 저장할 수 있다

    body = client.get("/api/me/favorites", headers=auth).get_json()
    assert body["total"] == 2
    ids = {r["policy_id"] for r in body["results"]}
    assert ids == {"P1", "P3"}

    p3 = next(r for r in body["results"] if r["policy_id"] == "P3")
    assert p3["apply_status"] == "closed"  # 마감돼도 목록에서 빼지 않는다
    saved = next(r for r in body["results"] if r["policy_id"] == "P1")
    assert saved["favorited_at"]
    assert saved["operating_org"] == "은평구청"  # 목록 API와 같은 필드를 쓴다

    assert client.delete("/api/me/favorites/P1", headers=auth).get_json()["favorited"] is False
    assert client.delete("/api/me/favorites/P1", headers=auth).status_code == 200  # 없어도 에러 아님
    assert client.get("/api/me/favorites", headers=auth).get_json()["total"] == 1

    assert client.put("/api/me/favorites/NOPE", headers=auth).status_code == 404
    assert client.put("/api/me/favorites/P1").status_code == 401  # 토큰 없이는 안 된다


def test_favorites_are_per_user(client, auth):
    client.put("/api/me/favorites/P1", headers=auth)
    other = signup(client, email="other@example.com").get_json()
    other_auth = {"Authorization": f"Bearer {other['token']}"}
    assert client.get("/api/me/favorites", headers=other_auth).get_json()["total"] == 0


def test_delete_account(client, auth):
    from app.extensions import db
    from app.models import DailyRecommendation, User, UserFavorite

    client.patch("/api/me", json={"birth_date": "1999-05-12", "region_code": "11380"}, headers=auth)
    client.put("/api/me/favorites/P1", headers=auth)
    client.get("/api/me/today", headers=auth)  # 오늘의 추천 저장

    assert client.delete("/api/me").status_code == 401  # 토큰 필요
    assert client.delete("/api/me", json={}, headers=auth).status_code == 400  # 비밀번호 필요
    wrong = client.delete("/api/me", json={"password": "wrong-pass"}, headers=auth)
    # 비밀번호를 잘못 쳤다고 로그아웃되면 안 되므로 401이 아니라 400이다
    assert (wrong.status_code, wrong.get_json()["error"]) == (400, "INVALID_REQUEST")
    assert client.get("/api/me", headers=auth).status_code == 200  # 계정은 그대로

    resp = client.delete("/api/me", json={"password": SIGNUP["password"]}, headers=auth)
    assert (resp.status_code, resp.get_json()) == (200, {"deleted": True})
    assert client.get("/api/me", headers=auth).status_code == 401  # 옛 토큰은 못 쓴다
    assert client.post("/api/auth/login", json=SIGNUP).status_code == 401
    # 회원의 데이터가 남지 않는다
    for model in (User, UserFavorite, DailyRecommendation):
        assert db.session.scalar(db.select(db.func.count()).select_from(model)) == 0
    assert signup(client).status_code == 201  # 같은 이메일로 다시 가입할 수 있다


def test_deleted_users_token_does_not_open_new_account(client, auth):
    # SQLite는 마지막 번호를 지우면 다음 가입자에게 같은 번호를 준다.
    # 탈퇴한 사람의 옛 토큰이 그 번호의 새 계정으로 통하면 안 된다
    from app.extensions import db
    from app.models import User

    old_id = db.session.scalar(db.select(User.id))
    client.delete("/api/me", json={"password": SIGNUP["password"]}, headers=auth)
    new = signup(client, email="new@example.com").get_json()
    if new["user"]["id"] != old_id:
        pytest.skip("이 DB(MySQL 등)는 지운 번호를 다시 주지 않아서 확인할 상황이 생기지 않는다")
    assert client.get("/api/me", headers=auth).status_code == 401
    me = client.get("/api/me", headers={"Authorization": f"Bearer {new['token']}"})
    assert me.get_json()["email"] == "new@example.com"


def test_old_token_does_not_open_account_recreated_with_same_email(client, auth):
    # 탈퇴하고 같은 이메일로 다시 가입해서 같은 번호를 받아도, 탈퇴 전 토큰은 새 계정에서 통하면 안 된다
    from app.extensions import db
    from app.models import User

    old_id = db.session.scalar(db.select(User.id))
    client.delete("/api/me", json={"password": SIGNUP["password"]}, headers=auth)
    new = signup(client).get_json()
    if new["user"]["id"] != old_id:
        pytest.skip("이 DB(MySQL 등)는 지운 번호를 다시 주지 않아서 확인할 상황이 생기지 않는다")
    assert client.get("/api/me", headers=auth).status_code == 401
    assert client.get("/api/me", headers={"Authorization": f"Bearer {new['token']}"}).status_code == 200


def test_token_is_cut_off_when_password_changes(client, auth):
    # 비밀번호 변경 API가 생기면 바꾸기 전 토큰은 모두 끊겨야 한다 (털린 토큰을 비밀번호 변경으로 막을 수 있게)
    from app.extensions import db
    from app.models import User
    from app.services.auth import hash_password

    user = db.session.scalar(db.select(User))
    user.password_hash = hash_password("new-secret-1234")
    db.session.commit()
    assert client.get("/api/me", headers=auth).status_code == 401


def test_token_without_account_key_is_rejected(app, client, auth):
    # 계정 구별 값(acc)이 없는 예전 형식 토큰은 받지 않는다. 다시 로그인하면 새 형식으로 받는다
    from datetime import datetime, timedelta, timezone

    import jwt

    now = datetime.now(timezone.utc)
    old = jwt.encode({"sub": "1", "iat": now, "exp": now + timedelta(days=1)}, app.config["JWT_SECRET"], algorithm="HS256")
    assert client.get("/api/me", headers={"Authorization": f"Bearer {old}"}).status_code == 401
