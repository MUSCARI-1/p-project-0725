"""챗봇 대화 저장(화면 왼쪽 기록 목록)과 대화에서 뽑은 관심 단어.

저장은 동의(chat_consent)한 회원만 한다. 게스트와 미동의 회원은 저장하지 않고,
그래도 챗봇은 그대로 동작해야 한다.
"""

import ai
import pytest

from app.services import chats


@pytest.fixture()
def auth(client):
    token = client.post("/api/auth/signup", json={"email": "a@example.com", "password": "secret1234"}).get_json()["token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def consented(client, auth):
    client.patch("/api/me", json={"chat_consent": True}, headers=auth)
    return auth


@pytest.fixture()
def other(client):
    token = client.post("/api/auth/signup", json={"email": "b@example.com", "password": "secret1234"}).get_json()["token"]
    h = {"Authorization": f"Bearer {token}"}
    client.patch("/api/me", json={"chat_consent": True}, headers=h)
    return h


def ask(client, headers=None, question="월세 지원 있어요?", session_id=None):
    body = {"question": question}
    if session_id is not None:
        body["session_id"] = session_id
    return client.post("/api/chat", json=body, headers=headers or {}).get_json()


# ---------- 1. 저장 여부 ----------

def test_guest_chat_is_not_saved(client):
    # 게스트 대화는 날아간다. 저장할 사람이 없기 때문이다
    assert ask(client)["session_id"] is None


def test_member_without_consent_is_not_saved(client, auth):
    # 동의하지 않은 회원도 저장하지 않는다. 챗봇 자체는 그대로 된다
    body = ask(client, auth)
    assert body["session_id"] is None
    assert body["answer"]
    assert client.get("/api/me/chats", headers=auth).get_json()["total"] == 0


def test_consented_member_is_saved(client, consented):
    body = ask(client, consented, question="월세가 너무 부담돼요")
    assert body["session_id"] is not None

    listed = client.get("/api/me/chats", headers=consented).get_json()
    assert listed["total"] == 1
    item = listed["results"][0]
    assert item["session_id"] == body["session_id"]
    assert item["title"] == "월세가 너무 부담돼요"  # 첫 질문이 목록 이름이 된다
    assert item["message_count"] == 2  # 내 말과 답변 한 쌍


# ---------- 2. 대화 이어가기 ----------

def test_same_session_is_appended(client, consented):
    first = ask(client, consented, question="월세 지원 있어요?")["session_id"]
    second = ask(client, consented, question="보증금 대출은요?", session_id=first)["session_id"]
    assert second == first  # 새 대화를 만들지 않고 이어 붙인다

    listed = client.get("/api/me/chats", headers=consented).get_json()
    assert listed["total"] == 1
    assert listed["results"][0]["message_count"] == 4


def test_read_session_returns_history_shape(client, consented):
    sid = ask(client, consented, question="월세 지원 있어요?")["session_id"]
    ask(client, consented, question="보증금 대출은요?", session_id=sid)

    body = client.get(f"/api/me/chats/{sid}", headers=consented).get_json()
    assert body["title"] == "월세 지원 있어요?"
    roles = [m["role"] for m in body["messages"]]
    assert roles == ["user", "assistant", "user", "assistant"]  # 오래된 것부터다
    assert body["messages"][0]["content"] == "월세 지원 있어요?"
    # POST /api/chat 의 history 와 같은 모양이라 그대로 다시 보낼 수 있다
    history = [{"role": m["role"], "content": m["content"]} for m in body["messages"]]
    assert client.post("/api/chat", json={"question": "또 물어요", "history": history}, headers=consented).status_code == 200


def test_new_session_when_id_omitted(client, consented):
    first = ask(client, consented, question="월세 질문")["session_id"]
    second = ask(client, consented, question="창업 질문")["session_id"]
    assert first != second
    assert client.get("/api/me/chats", headers=consented).get_json()["total"] == 2


# ---------- 3. 남의 대화 ----------

def test_other_members_session_is_not_reachable(client, consented, other):
    mine = ask(client, consented)["session_id"]
    # 403이 아니라 404다. 403을 주면 그 번호의 대화가 있다는 사실이 새기 때문이다
    assert client.get(f"/api/me/chats/{mine}", headers=other).status_code == 404
    assert client.delete(f"/api/me/chats/{mine}", headers=other).status_code == 404
    # 남의 번호를 넣고 말을 걸어도 그 대화에 끼어들 수 없다
    assert ask(client, other, session_id=mine)["session_id"] is None
    assert client.get(f"/api/me/chats/{mine}", headers=consented).get_json()["messages"]


def test_chats_require_login(client):
    assert client.get("/api/me/chats").status_code == 401
    assert client.get("/api/me/chats/1").status_code == 401
    assert client.delete("/api/me/chats/1").status_code == 401


def test_missing_session_is_404(client, consented):
    assert client.get("/api/me/chats/99999", headers=consented).status_code == 404


def test_bad_session_id_is_400(client, consented):
    for value in ("abc", -1, 0, True, 1.5):
        resp = client.post("/api/chat", json={"question": "질문", "session_id": value}, headers=consented)
        assert resp.status_code == 400, f"{value!r} 를 막지 못했다"


# ---------- 4. 삭제 ----------

def test_delete_session(client, consented):
    sid = ask(client, consented)["session_id"]
    assert client.delete(f"/api/me/chats/{sid}", headers=consented).get_json() == {"deleted": True}
    assert client.get("/api/me/chats", headers=consented).get_json()["total"] == 0
    assert client.get(f"/api/me/chats/{sid}", headers=consented).status_code == 404


def test_withdrawing_consent_deletes_chats(client, consented):
    ask(client, consented)
    assert client.get("/api/me/chats", headers=consented).get_json()["total"] == 1

    client.patch("/api/me", json={"chat_consent": False}, headers=consented)
    # 동의 없이 남은 대화 기록이 있으면 철회한 의미가 없다
    assert client.get("/api/me/chats", headers=consented).get_json()["total"] == 0
    # 철회한 뒤에는 새로 저장하지도 않는다
    assert ask(client, consented)["session_id"] is None


def test_delete_account_removes_chats(app, client, consented):
    from app.extensions import db
    from app.models import ChatMessage, ChatSession

    ask(client, consented)
    client.delete("/api/me", json={"password": "secret1234"}, headers=consented)
    # 대화만이 아니라 그 안의 말까지 지운다. SQLite는 외래키 CASCADE가 꺼져 있어서 남기 쉽다
    assert db.session.scalar(db.select(db.func.count(ChatSession.id))) == 0
    assert db.session.scalar(db.select(db.func.count(ChatMessage.id))) == 0


def test_old_sessions_are_pruned(client, consented, monkeypatch):
    monkeypatch.setattr(chats, "SESSION_MAX", 3)
    for i in range(5):
        ask(client, consented, question=f"질문 {i}")
    listed = client.get("/api/me/chats", headers=consented).get_json()
    assert listed["total"] == 3  # 오래된 것부터 지운다
    assert [r["title"] for r in listed["results"]] == ["질문 4", "질문 3", "질문 2"]


# ---------- 5. 개인정보 가리기 ----------

def test_personal_info_is_masked_before_saving(client, consented):
    # Gemini로 보낼 때만 가리고 저장할 때 안 가리면, 외부로는 안 나가도 우리 DB에 평문으로 남는다
    sid = ask(client, consented, question="010-1234-5678로 연락주세요 abc@gmail.com 이에요")["session_id"]
    saved = client.get(f"/api/me/chats/{sid}", headers=consented).get_json()
    content = saved["messages"][0]["content"]
    assert "010-1234-5678" not in content
    assert "abc@gmail.com" not in content
    assert "[전화번호]" in content and "[이메일]" in content
    # 목록 제목도 가린 글에서 만든다. 제목은 대화를 안 열어도 보이는 자리라 더 눈에 띈다
    assert "010-1234-5678" not in saved["title"]
    assert "010-1234-5678" not in client.get("/api/me/chats", headers=consented).get_json()["results"][0]["title"]


def test_resident_number_is_masked(client, consented):
    sid = ask(client, consented, question="제 주민번호는 990512-1234567 입니다")["session_id"]
    content = client.get(f"/api/me/chats/{sid}", headers=consented).get_json()["messages"][0]["content"]
    assert "990512-1234567" not in content
    assert "[주민번호]" in content


def test_masking_keeps_the_rest(client, consented):
    # 지역·나이·금액은 정책을 찾는 데 필요해서 가리지 않는다
    sid = ask(client, consented, question="은평구 사는 27살이고 월 200만원 법니다")["session_id"]
    content = client.get(f"/api/me/chats/{sid}", headers=consented).get_json()["messages"][0]["content"]
    assert content == "은평구 사는 27살이고 월 200만원 법니다"


# ---------- 6. 대화에서 관심 단어 뽑기 ----------

def test_keywords_from_chat_after_three_messages(client, consented, monkeypatch):
    calls = []

    def fake(messages):
        calls.append(list(messages))
        return ["보증금", "대출", "월세"]

    monkeypatch.setattr(ai, "keywords_from_chat", fake)

    sid = ask(client, consented, question="월세가 부담돼요")["session_id"]
    ask(client, consented, question="보증금 대출은요?", session_id=sid)
    # 말할 때마다 부르면 AI 호출이 그만큼 늘어 느려진다. 아직 안 부른다
    assert calls == []
    assert client.get("/api/me", headers=consented).get_json()["ai_keywords"] == []

    ask(client, consented, question="은평구 살아요", session_id=sid)
    assert len(calls) == 1
    assert calls[0] == ["월세가 부담돼요", "보증금 대출은요?", "은평구 살아요"]  # 사용자 말만, 오래된 것부터

    body = client.get("/api/me", headers=consented).get_json()
    assert body["ai_keywords"] == ["보증금", "대출", "월세"]
    assert body["ai_keywords_updated_at"] is not None


def test_keywords_not_collected_without_consent(client, auth, monkeypatch):
    monkeypatch.setattr(ai, "keywords_from_chat", lambda m: ["월세"])
    for q in ("하나", "둘", "셋"):
        ask(client, auth, question=q)
    assert client.get("/api/me", headers=auth).get_json()["ai_keywords"] == []


def test_keywords_failure_keeps_previous(client, consented, monkeypatch):
    monkeypatch.setattr(ai, "keywords_from_chat", lambda m: ["월세", "주거비"])
    sid = ask(client, consented, question="하나")["session_id"]
    ask(client, consented, question="둘", session_id=sid)
    ask(client, consented, question="셋", session_id=sid)
    assert client.get("/api/me", headers=consented).get_json()["ai_keywords"] == ["월세", "주거비"]

    def boom(messages):
        raise RuntimeError("한도 초과")

    monkeypatch.setattr(ai, "keywords_from_chat", boom)
    for q in ("넷", "다섯", "여섯"):
        assert ask(client, consented, question=q, session_id=sid)["answer"]  # 챗봇은 그대로 된다
    # 못 뽑았다고 예전 단어를 지우지 않는다
    assert client.get("/api/me", headers=consented).get_json()["ai_keywords"] == ["월세", "주거비"]
