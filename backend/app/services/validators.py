from __future__ import annotations

import re
from datetime import date, datetime

from ..errors import invalid
from ..utils import int_value
from . import codes, regions


def calc_age(birth: date, today: date) -> int:
    # 만 나이
    return today.year - birth.year - ((today.month, today.day) < (birth.month, birth.day))


def _optional_enum(body: dict, key: str):
    value = body.get(key)
    if value is None:
        return None
    allowed = codes.REQUEST_ENUMS[key]
    if value not in allowed:
        raise invalid(f"{key} 는 {', '.join(allowed)} 중 하나여야 합니다.")
    return value


# 상한이 없으면 아주 큰 수가 DB 정수 칸을 넘쳐서 500이 난다. 실제로 나올 수 없는 값은 미리 막는다
INT_RANGES = {
    "annual_income": (0, 1_000_000),  # 만 원 단위, 100억 원
    "household_size": (1, 20),
}


def _optional_int(body: dict, key: str):
    value = body.get(key)
    if value is None:
        return None
    lo, hi = INT_RANGES[key]
    if isinstance(value, bool) or not isinstance(value, int) or not lo <= value <= hi:
        raise invalid(f"{key} 는 {lo}~{hi} 사이의 정수 또는 null 이어야 합니다.")
    return value


def _birth_date(value, today: date) -> date:
    if not isinstance(value, str):
        raise invalid("birth_date 는 필수입니다. (YYYY-MM-DD)")
    try:
        birth = datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        raise invalid("birth_date 형식이 올바르지 않습니다.")
    if birth > today:
        raise invalid("birth_date 가 미래 날짜입니다.")
    return birth


def _age_and_birth(body: dict, today: date) -> tuple[date | None, int]:
    """생년월일이나 나이 중 하나는 있어야 한다. 둘 다 오면 생년월일로 계산한다.

    화면에서는 나이를 직접 받는 쪽이 사용자한테 편해서 둘 다 받는다.
    다만 회원 프로필에는 생년월일을 받는다. 나이를 저장하면 생일이 지났을 때 틀어진다.
    """
    raw_birth = body.get("birth_date")
    if raw_birth not in (None, ""):
        birth = _birth_date(raw_birth, today)
        return birth, calc_age(birth, today)
    age = body.get("age")
    if age is None:
        raise invalid("birth_date 또는 age 중 하나는 필요합니다.")
    if isinstance(age, bool) or not isinstance(age, int) or not 0 <= age <= 120:
        raise invalid("age 는 0~120 사이의 정수여야 합니다.")
    return None, age


def _income_is_estimated(body: dict, annual_income) -> bool:
    value = body.get("income_is_estimated", False)
    if not isinstance(value, bool):
        raise invalid("income_is_estimated 는 true 또는 false 여야 합니다.")
    # 소득을 안 보냈으면 추정이고 말고가 없다
    return value and annual_income is not None


def _region_code(value):
    if value in (None, ""):
        return None
    if not (isinstance(value, str) and value.isdigit() and len(value) == 5):
        raise invalid("region_code 는 5자리 숫자 문자열이어야 합니다.")
    if not regions.is_valid(value):
        raise invalid(f"region_code '{value}' 는 지역 목록에 없습니다. (GET /api/regions 참고)")
    return value


def _categories(value) -> list[str]:
    raw = value or []
    if not isinstance(raw, list) or not all(isinstance(c, str) for c in raw):
        raise invalid("categories 는 문자열 배열이어야 합니다.")
    out = []
    for c in raw:
        norm = codes.normalize_category(c)
        if norm not in codes.CATEGORIES:
            raise invalid(f"categories 값 '{c}' 는 {', '.join(codes.CATEGORIES)} 중 하나여야 합니다.")
        if norm not in out:
            out.append(norm)
    return out


def parse_recommend_request(body: dict, today: date, default_size: int, max_size: int) -> dict:
    birth, age = _age_and_birth(body, today)
    region_code = _region_code(body.get("region_code"))
    categories = _categories(body.get("categories"))
    annual_income = _optional_int(body, "annual_income")

    message = body.get("message")
    if message is not None and not isinstance(message, str):
        raise invalid("message 는 문자열이어야 합니다.")
    message = (message or "").strip()
    if len(message) > 1000:
        raise invalid("message 는 1000자 이하로 입력해 주세요.")

    return {
        "birth_date": birth.isoformat() if birth else None,
        "age": age,
        "region_code": region_code,
        # 보낸 값은 쓰지 않고 코드로 찾는다. AI 프롬프트에 들어가는 값이라 아무 글이나 받지 않는다
        "region_name": regions.name_of(region_code) if region_code else None,
        "marital_status": _optional_enum(body, "marital_status"),
        "job_status": _optional_enum(body, "job_status"),
        "education": _optional_enum(body, "education"),
        "annual_income": annual_income,
        "income_is_estimated": _income_is_estimated(body, annual_income),
        "household_size": _optional_int(body, "household_size"),
        "categories": categories,
        "message": message,
        "page": int_value(body.get("page"), "page", 1, 1, 10_000),
        "size": int_value(body.get("size"), "size", default_size, 1, max_size),
    }


HISTORY_CONTENT_MAX = 1000


def parse_chat_request(body: dict) -> dict:
    question = body.get("question")
    if not isinstance(question, str) or not question.strip():
        raise invalid("question 은 필수입니다.")
    if len(question) > 500:
        raise invalid("question 은 500자 이하로 입력해 주세요.")

    policy_id = body.get("policy_id")
    if policy_id is not None and (not isinstance(policy_id, str) or not policy_id.strip()):
        raise invalid("policy_id 는 문자열이어야 합니다.")

    history = body.get("history") or []
    if not isinstance(history, list) or len(history) > 20:
        raise invalid("history 는 최대 20개의 배열이어야 합니다.")
    for h in history:
        if not (isinstance(h, dict) and h.get("role") in ("user", "assistant") and isinstance(h.get("content"), str)):
            raise invalid("history 항목은 { role: user|assistant, content: 문자열 } 형식이어야 합니다.")

    return {
        "question": question.strip(),
        "policy_id": policy_id.strip() if policy_id else None,
        # 이전 대화는 AI 프롬프트에 그대로 들어가서 길이만큼 요금이 나간다. 맥락만 알면 되므로 잘라서 넘긴다.
        # 에러로 막지 않는 건, 챗봇의 긴 답변을 프론트가 그대로 돌려보내도 대화가 끊기지 않게 하려는 것이다
        "history": [{"role": h["role"], "content": h["content"][:HISTORY_CONTENT_MAX]} for h in history],
        # 정책을 안 고르고 물었을 때, AI가 사용자 지역·전국 정책을 먼저 찾게 하는 데 쓴다
        "region_code": _region_code(body.get("region_code")),
        # 이어서 하는 대화면 앞 응답에서 받은 번호를 그대로 돌려보낸다. 없으면 새 대화로 저장한다
        "session_id": _session_id(body.get("session_id")),
    }


def _session_id(value) -> int | None:
    if value is None:
        return None
    # 자바스크립트에서 숫자를 문자열로 보내는 일이 잦아서 둘 다 받는다
    if isinstance(value, bool) or not isinstance(value, (int, str)):
        raise invalid("session_id 는 숫자여야 합니다.")
    try:
        number = int(value)
    except ValueError:
        raise invalid("session_id 는 숫자여야 합니다.") from None
    if number <= 0:
        raise invalid("session_id 는 1 이상이어야 합니다.")
    return number


EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
MIN_PASSWORD_LENGTH = 8
# 특수문자·대문자를 강제하지는 않는다. 뻔한 패턴으로 수렴해서 실제로 더 약해진다는 게
# 요즘 권고(NIST SP 800-63B)다. 대신 아주 긴 입력은 막는다. 해시 계산에 CPU를 갈아 넣는
# 요청을 반복해서 보내면 서버가 느려진다.
MAX_PASSWORD_LENGTH = 128
# 추천 요청과 같은 이름·단위를 쓴다. 저장한 프로필을 변환 없이 추천 요청으로 옮기기 위해서다
PROFILE_FIELDS = (
    "birth_date", "region_code", "marital_status", "job_status", "education",
    "annual_income", "income_is_estimated", "household_size", "categories",
)


def parse_chat_consent(body: dict) -> bool | None:
    """대화 내용 저장·활용 동의 값을 읽는다. 보내지 않았으면 None(바꾸지 않음)이다.

    동의한 시각은 서버가 직접 찍는다. 클라이언트가 chat_consent_at을 보내도 무시한다.
    동의 기록은 나중에 '언제 동의받았는지'를 따질 근거라서 고쳐 쓸 수 있으면 안 된다.
    """
    if "chat_consent" not in body:
        return None
    value = body["chat_consent"]
    if not isinstance(value, bool):
        raise invalid("chat_consent 는 true 또는 false 여야 합니다.")
    return value


def _email(body: dict) -> str:
    value = body.get("email")
    if not isinstance(value, str) or not EMAIL_PATTERN.match(value.strip()):
        raise invalid("email 형식이 올바르지 않습니다.")
    # 대소문자만 다른 계정이 따로 생기지 않게 소문자로 맞춘다
    email = value.strip().lower()
    if len(email) > 255:
        raise invalid("email 은 255자 이하여야 합니다.")
    return email


def parse_signup_request(body: dict) -> dict:
    password = body.get("password")
    if not isinstance(password, str) or not MIN_PASSWORD_LENGTH <= len(password) <= MAX_PASSWORD_LENGTH:
        raise invalid(f"password 는 {MIN_PASSWORD_LENGTH}자 이상 {MAX_PASSWORD_LENGTH}자 이하여야 합니다.")
    nickname = body.get("nickname")
    if nickname is not None and not isinstance(nickname, str):
        raise invalid("nickname 은 문자열이어야 합니다.")
    return {"email": _email(body), "password": password, "nickname": (nickname or "").strip()[:50]}


def parse_login_request(body: dict) -> dict:
    password = body.get("password")
    # 대조할 때도 해시를 계산하므로 로그인에서도 길이를 막는다
    if not isinstance(password, str) or not password or len(password) > MAX_PASSWORD_LENGTH:
        raise invalid("password 는 필수입니다.")
    return {"email": _email(body), "password": password}


def parse_delete_account_request(body: dict) -> str:
    password = body.get("password")
    if not isinstance(password, str) or not password or len(password) > MAX_PASSWORD_LENGTH:
        raise invalid("탈퇴하려면 password 를 보내 주세요.")
    return password


def parse_profile_update(body: dict, today: date) -> dict:
    """보낸 항목만 돌려준다. ai_keywords는 사용자가 고치는 값이 아니라서 보내도 무시한다."""
    changes: dict = {}
    for key in PROFILE_FIELDS:
        if key not in body:
            continue
        if key == "birth_date":
            changes[key] = _birth_date(body[key], today) if body[key] is not None else None
        elif key == "region_code":
            changes[key] = _region_code(body[key])
        elif key == "categories":
            changes[key] = _categories(body[key])
        elif key in ("annual_income", "household_size"):
            changes[key] = _optional_int(body, key)
        elif key == "income_is_estimated":
            if not isinstance(body[key], bool):
                raise invalid("income_is_estimated 는 true 또는 false 여야 합니다.")
            changes[key] = body[key]
        else:
            changes[key] = _optional_enum(body, key)
    return changes
