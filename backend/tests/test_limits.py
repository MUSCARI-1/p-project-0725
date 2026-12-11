import pytest

from app import create_app
from app.config import TestConfig
from app.extensions import db, limiter
from app.services.sync import upsert_policies
from tests.conftest import ITEMS


class LimitedConfig(TestConfig):
    RATELIMIT_ENABLED = True
    RATELIMIT_STORAGE_URI = "memory://"
    LIMIT_LOGIN = "8 per minute"
    LIMIT_LOGIN_FAIL = "3 per minute"
    LIMIT_SIGNUP = "2 per minute"
    LIMIT_PASSWORD_FAIL = "2 per minute"
    LIMIT_AI = "2 per minute"
    LIMIT_CHAT = "2 per minute"


@pytest.fixture()
def client():
    app = create_app(LimitedConfig)
    with app.app_context():
        db.create_all()
        upsert_policies(ITEMS)
        limiter.reset()
        yield app.test_client()
        db.session.remove()
        db.drop_all()


def login(client, email, password, ip="10.0.0.1"):
    return client.post(
        "/api/auth/login", json={"email": email, "password": password}, environ_base={"REMOTE_ADDR": ip}
    )


def test_login_failures_are_limited_per_ip_and_account(client):
    client.post("/api/auth/signup", json={"email": "jin@example.com", "password": "secret1234"})

    for _ in range(3):
        assert login(client, "jin@example.com", "wrong-pass").status_code == 401
    # 다 틀린 뒤에는 맞는 비밀번호도 막힌다 (계속 대입해 보지 못하게)
    blocked = login(client, "JIN@example.com", "secret1234")  # 대소문자만 바꿔서 피해 갈 수 없다
    assert blocked.status_code == 429
    assert blocked.get_json() == {"error": "TOO_MANY_REQUESTS", "message": "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요."}
    assert int(blocked.headers["Retry-After"]) > 0

    # 다른 곳(IP)에 있는 진짜 주인은 막히지 않는다. 남이 일부러 틀려서 잠그지 못하게
    assert login(client, "jin@example.com", "secret1234", ip="10.0.0.2").status_code == 200


def test_successful_logins_do_not_count_as_failures(client):
    client.post("/api/auth/signup", json={"email": "jin@example.com", "password": "secret1234"})
    for _ in range(5):
        assert login(client, "jin@example.com", "secret1234").status_code == 200


def test_login_attempts_are_limited_per_ip(client):
    # 계정을 바꿔 가며 시도해도 IP 하나가 보내는 로그인 수는 정해져 있다
    codes = [login(client, f"user{i}@example.com", "wrong-pass").status_code for i in range(9)]
    assert codes[:8] == [401] * 8
    assert codes[8] == 429


def test_signup_is_limited(client):
    codes = [
        client.post("/api/auth/signup", json={"email": f"u{i}@example.com", "password": "secret1234"}).status_code
        for i in range(3)
    ]
    assert codes == [201, 201, 429]


def test_delete_account_password_failures_are_limited(client):
    token = client.post("/api/auth/signup", json={"email": "jin@example.com", "password": "secret1234"}).get_json()[
        "token"
    ]
    auth = {"Authorization": f"Bearer {token}"}
    for _ in range(2):
        assert client.delete("/api/me", json={"password": "wrong-pass"}, headers=auth).status_code == 400
    assert client.delete("/api/me", json={"password": "secret1234"}, headers=auth).status_code == 429


def test_ai_endpoints_are_limited(client):
    body = {"age": 25, "region_code": "11380"}
    assert [client.post("/api/recommend", json=body).status_code for _ in range(3)] == [200, 200, 429]
    assert [client.post("/api/chat", json={"question": "월세"}).status_code for _ in range(3)] == [200, 200, 429]
