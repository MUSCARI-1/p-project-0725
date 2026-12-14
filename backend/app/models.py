from datetime import date, datetime
from typing import Optional

from sqlalchemy import JSON, Boolean, Date, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .extensions import db


class Policy(db.Model):
    __tablename__ = "policies"

    policy_id: Mapped[str] = mapped_column(String(30), primary_key=True)
    name: Mapped[str] = mapped_column(String(255))
    keywords: Mapped[str] = mapped_column(String(500), default="")
    category: Mapped[str] = mapped_column(String(50), default="", index=True)
    sub_category: Mapped[str] = mapped_column(String(100), default="")
    summary: Mapped[str] = mapped_column(Text, default="")
    support: Mapped[str] = mapped_column(Text, default="")

    apply_period_code: Mapped[str] = mapped_column(String(10), default="")
    apply_start: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    apply_end: Mapped[Optional[date]] = mapped_column(Date, nullable=True, index=True)
    apply_method: Mapped[str] = mapped_column(Text, default="")
    screening_method: Mapped[str] = mapped_column(Text, default="")
    documents_text: Mapped[str] = mapped_column(Text, default="")
    apply_url: Mapped[str] = mapped_column(String(1000), default="")
    ref_url: Mapped[str] = mapped_column(String(1000), default="")
    ref_url2: Mapped[str] = mapped_column(String(1000), default="")

    # None이면 나이 제한이 없다
    min_age: Mapped[Optional[int]] = mapped_column(Integer, nullable=True, index=True)
    max_age: Mapped[Optional[int]] = mapped_column(Integer, nullable=True, index=True)
    marital_code: Mapped[str] = mapped_column(String(10), default="")
    job_codes: Mapped[str] = mapped_column(String(200), default="")
    school_codes: Mapped[str] = mapped_column(String(200), default="")
    major_codes: Mapped[str] = mapped_column(String(200), default="")
    special_codes: Mapped[str] = mapped_column(String(200), default="")
    income_cond_code: Mapped[str] = mapped_column(String(10), default="")
    # 단위는 만 원이다
    income_min: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    income_max: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    income_text: Mapped[str] = mapped_column(Text, default="")

    extra_qualification: Mapped[str] = mapped_column(Text, default="")
    excluded_targets: Mapped[str] = mapped_column(Text, default="")
    etc: Mapped[str] = mapped_column(Text, default="")

    supervising_org: Mapped[str] = mapped_column(String(255), default="")
    operating_org: Mapped[str] = mapped_column(String(255), default="")

    raw: Mapped[dict] = mapped_column(JSON)
    # frstRegDt(최초 등록일)와 lastMdfcnDt(최종 수정일)는 다르다.
    # '새로 올라온 정책'은 등록일 기준이어야 한다. 수정일은 오타 하나만 고쳐도 올라간다.
    first_registered_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True, index=True)
    source_updated_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    synced_at: Mapped[datetime] = mapped_column(DateTime)


# zipCd, lclsfNm에 값이 콤마로 여러 개 들어 있어서 별도 테이블로 분리한다
class PolicyRegion(db.Model):
    __tablename__ = "policy_regions"

    policy_id: Mapped[str] = mapped_column(
        String(30), ForeignKey("policies.policy_id", ondelete="CASCADE"), primary_key=True
    )
    region_code: Mapped[str] = mapped_column(String(10), primary_key=True, index=True)


class PolicyCategory(db.Model):
    __tablename__ = "policy_categories"

    policy_id: Mapped[str] = mapped_column(
        String(30), ForeignKey("policies.policy_id", ondelete="CASCADE"), primary_key=True
    )
    category: Mapped[str] = mapped_column(String(50), primary_key=True, index=True)


class User(db.Model):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True)
    # werkzeug의 scrypt 해시는 160자가 넘는다
    password_hash: Mapped[str] = mapped_column(String(255))
    nickname: Mapped[str] = mapped_column(String(50), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)

    # 아래 프로필 컬럼은 POST /api/recommend 요청 필드와 이름·단위·None의 의미를 그대로 맞춘다.
    # 나이는 생일이 지나면 바뀌므로 저장하지 않고 birth_date로 그때그때 계산한다 (validators.calc_age)
    birth_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    region_code: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)
    marital_status: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    job_status: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    education: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    # 단위는 만 원이다
    annual_income: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    # 월 소득을 12배 한 값이면 True다. 판단 근거에 '추정'이라고 밝혀야 해서 같이 저장한다
    income_is_estimated: Mapped[bool] = mapped_column(Boolean, default=False)
    household_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    categories: Mapped[list] = mapped_column(JSON, default=list)
    profile_updated_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # AI가 상황 문장에서 뽑은 관심 키워드다 (ai.understand_message의 keywords).
    # 위 categories는 사용자가 직접 고른 값이라 서로 덮어쓰지 않게 따로 둔다.
    # '최근 OO 질문 기준 추천' 문구를 만들려면 언제 뽑았는지도 있어야 한다.
    ai_keywords: Mapped[list] = mapped_column(JSON, default=list)
    ai_keywords_updated_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # 대화 내용을 저장해 두고 맞춤 추천에 쓰는 것에 동의했는지. 기본은 동의 안 함이다.
    # chat_consent_at은 마지막으로 동의·철회를 누른 시각이고, None이면 아직 물어본 적이 없다는 뜻이다.
    # False 하나로는 '거절했다'와 '아직 안 물어봤다'를 구분할 수 없어서 시각을 같이 둔다.
    # 거절한 사람에게 동의 팝업을 다시 띄우지 않으려면 그 구분이 필요하다.
    chat_consent: Mapped[bool] = mapped_column(Boolean, default=False)
    chat_consent_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)


# GET /api/me/today 결과를 회원마다 하루 동안 저장해 둔다. 추천 한 번에 AI를 불러 몇 초씩 걸려서다.
# 날짜가 바뀌거나, 프로필·관심 단어가 바뀌거나(input_hash), 정책을 새로 받으면 다시 계산한다
class DailyRecommendation(db.Model):
    __tablename__ = "daily_recommendations"

    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    day: Mapped[date] = mapped_column(Date)
    input_hash: Mapped[str] = mapped_column(String(40))
    payload: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)


# sync-policies --prune 으로 정책이 삭제되면 관심 목록에서도 함께 사라진다
class UserFavorite(db.Model):
    __tablename__ = "user_favorites"

    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    policy_id: Mapped[str] = mapped_column(
        String(30), ForeignKey("policies.policy_id", ondelete="CASCADE"), primary_key=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)


# 챗봇 대화 한 건이다. 화면 왼쪽 목록에서 고르면 그 대화를 이어서 볼 수 있게 저장한다.
# 동의(users.chat_consent)한 회원만 저장하고, 게스트 대화는 저장하지 않는다.
class ChatSession(db.Model):
    __tablename__ = "chat_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # 목록에 보여 줄 이름이다. 첫 질문 앞부분을 잘라서 쓴다
    title: Mapped[str] = mapped_column(String(100), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)
    # 목록을 최근 대화 순으로 정렬하는 기준이다. 말이 오갈 때마다 갱신한다
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, index=True)


# 대화 안의 말 한 마디다. role 은 user 또는 assistant 로, POST /api/chat 의 history 와 같은 모양이다.
# 그래야 저장한 대화를 변환 없이 history 로 되돌려 보낼 수 있다
class ChatMessage(db.Model):
    __tablename__ = "chat_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    session_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("chat_sessions.id", ondelete="CASCADE"), index=True
    )
    role: Mapped[str] = mapped_column(String(10))
    # 긴 답변이 들어오므로 Text 를 쓴다. 저장 전에 길이를 자른다
    content: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)
