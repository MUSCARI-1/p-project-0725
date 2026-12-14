"""챗봇 대화 저장과 조회.

동의(users.chat_consent)한 회원의 대화만 저장한다. 게스트와 미동의 회원은 저장하지 않고,
그래도 챗봇 자체는 그대로 동작한다. 자세한 기준은 backend/README.md 의 동의 절을 보라.
"""

from datetime import datetime

from sqlalchemy import delete, func, select

from ..errors import not_found
from ..extensions import db
from ..models import ChatMessage, ChatSession, User
from . import ai_adapter

TITLE_MAX = 100  # 목록에 보여 줄 이름 길이. 모델의 String(100)과 맞춘다
CONTENT_MAX = 2000  # 저장할 말 한 마디의 길이. 챗봇 답변이 길어도 이만큼만 남긴다
SESSION_MAX = 30  # 회원 한 명이 가질 수 있는 대화 수. 넘으면 오래된 것부터 지운다
HISTORY_MAX = 20  # 대화를 이어서 열 때 돌려줄 말의 수. POST /api/chat 의 history 상한과 같다
KEYWORD_EVERY = 3  # 사용자 말이 이만큼 쌓일 때마다 한 번 관심 단어를 뽑는다


def _title_from(question: str) -> str:
    text = " ".join(question.split())
    return text[:TITLE_MAX] if text else "새 대화"


def session_of(user: User, session_id: int) -> ChatSession:
    """내 대화인지 확인하고 돌려준다. 남의 대화 번호를 넣으면 404다.

    403이 아니라 404인 이유는, 403을 주면 '그 번호의 대화가 있긴 하다'는 사실이 새기 때문이다.
    """
    row = db.session.get(ChatSession, session_id)
    if row is None or row.user_id != user.id:
        raise not_found(f"대화를 찾을 수 없습니다: {session_id}")
    return row


def _drop(session_ids: list[int]) -> None:
    """대화와 그 안의 말을 지운다. SQLite는 외래키 CASCADE가 꺼져 있어서 딸린 행을 직접 지운다."""
    if not session_ids:
        return
    db.session.execute(delete(ChatMessage).where(ChatMessage.session_id.in_(session_ids)))
    db.session.execute(delete(ChatSession).where(ChatSession.id.in_(session_ids)))


def _prune(user: User) -> None:
    _drop(
        list(
            db.session.scalars(
                select(ChatSession.id)
                .where(ChatSession.user_id == user.id)
                .order_by(ChatSession.updated_at.desc(), ChatSession.id.desc())
                .offset(SESSION_MAX)
            )
        )
    )


def save_turn(user: User | None, session_id: int | None, question: str, answer: str) -> int | None:
    """주고받은 말 한 쌍을 저장하고 대화 번호를 돌려준다. 저장하지 않는 경우에는 None이다.

    저장은 덤이라서 실패해도 챗봇 답변은 그대로 나가야 한다. 그래서 예외를 삼킨다.
    """
    if user is None or not user.chat_consent:
        return None
    # 전화번호·이메일·주민번호는 가리고 저장한다. Gemini로 보낼 때만 가리고 저장할 때 안 가리면
    # 외부로는 안 나가도 우리 DB에 평문으로 남는다. 목록 제목도 가린 글에서 만든다
    question = ai_adapter.mask_personal_info(question)
    answer = ai_adapter.mask_personal_info(answer)
    try:
        if session_id is None:
            row = ChatSession(user_id=user.id, title=_title_from(question))
            db.session.add(row)
            db.session.flush()  # id를 받아야 메시지를 붙일 수 있다
        else:
            row = session_of(user, session_id)
        now = datetime.now()
        db.session.add(ChatMessage(session_id=row.id, role="user", content=question[:CONTENT_MAX], created_at=now))
        db.session.add(ChatMessage(session_id=row.id, role="assistant", content=answer[:CONTENT_MAX], created_at=now))
        row.updated_at = now
        _prune(user)
        db.session.commit()
        return row.id
    except Exception:
        db.session.rollback()
        return None


def _user_messages(session_id: int) -> list[str]:
    return list(
        db.session.scalars(
            select(ChatMessage.content)
            .where(ChatMessage.session_id == session_id, ChatMessage.role == "user")
            .order_by(ChatMessage.id)
        )
    )


def remember_keywords(user: User | None, session_id: int | None) -> None:
    """대화에서 관심 단어를 뽑아 회원 정보에 저장한다. 「오늘의 추천」이 이 단어로 정렬한다.

    대화가 언제 끝나는지 알 수 없어서, 사용자 말이 KEYWORD_EVERY개 쌓일 때마다 한 번만 뽑는다.
    말할 때마다 뽑으면 그만큼 AI 호출이 늘어 응답이 느려지고 요금도 더 나간다.
    """
    if user is None or not user.chat_consent or session_id is None:
        return
    messages = _user_messages(session_id)
    if not messages or len(messages) % KEYWORD_EVERY != 0:
        return
    words = ai_adapter.keywords_from_chat(messages)
    if not words:  # 못 뽑았으면 예전 단어를 지우지 않는다
        return
    user.ai_keywords = words
    user.ai_keywords_updated_at = datetime.now()
    db.session.commit()


def list_sessions(user: User) -> dict:
    counts = (
        select(ChatMessage.session_id, func.count(ChatMessage.id).label("n"))
        .group_by(ChatMessage.session_id)
        .subquery()
    )
    rows = db.session.execute(
        select(ChatSession, func.coalesce(counts.c.n, 0))
        .outerjoin(counts, counts.c.session_id == ChatSession.id)
        .where(ChatSession.user_id == user.id)
        .order_by(ChatSession.updated_at.desc(), ChatSession.id.desc())
    ).all()
    results = [
        {
            "session_id": s.id,
            "title": s.title,
            "message_count": n,
            "created_at": s.created_at.isoformat(),
            "updated_at": s.updated_at.isoformat(),
        }
        for s, n in rows
    ]
    return {"total": len(results), "results": results}


def read_session(user: User, session_id: int) -> dict:
    row = session_of(user, session_id)
    messages = list(
        db.session.scalars(
            select(ChatMessage).where(ChatMessage.session_id == row.id).order_by(ChatMessage.id.desc()).limit(HISTORY_MAX)
        )
    )
    messages.reverse()  # 화면과 history 는 오래된 것부터다
    return {
        "session_id": row.id,
        "title": row.title,
        "created_at": row.created_at.isoformat(),
        "updated_at": row.updated_at.isoformat(),
        # POST /api/chat 의 history 와 같은 모양이라 그대로 다시 보낼 수 있다
        "messages": [{"role": m.role, "content": m.content, "created_at": m.created_at.isoformat()} for m in messages],
    }


def delete_session(user: User, session_id: int) -> None:
    _drop([session_of(user, session_id).id])
    db.session.commit()


def delete_all(user: User) -> int:
    """회원의 대화를 모두 지운다. 동의를 철회할 때와 탈퇴할 때 쓴다. commit은 부르는 쪽에서 한다."""
    ids = list(db.session.scalars(select(ChatSession.id).where(ChatSession.user_id == user.id)))
    _drop(ids)
    return len(ids)
