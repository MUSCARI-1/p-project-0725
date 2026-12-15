from __future__ import annotations  # 타입 표시를 최신 문법으로 쓰기 위한 코드입니다

import re  # 정규식(글자 패턴 찾기)을 쓰기 위한 모듈입니다

TRIVIAL = re.compile(r"^\s*(-|없음|해당\s*없음|해당사항\s*없음|제한\s*없음|공고문\s*(참조|참고|확인))?\s*$")  # '없음', '공고문 참조'처럼 내용이 없는 글을 찾는 패턴입니다


def clean(text) -> str:  # 의미 없는 글이면 빈 문자열로 바꿔 주는 함수입니다
    text = (text or "").strip()  # None이면 빈 문자열로 바꾸고 앞뒤 공백을 지웁니다
    return "" if TRIVIAL.match(text) else text  # '없음' 같은 글이면 빈 문자열, 아니면 그대로 돌려줍니다


def search_text(p: dict) -> str:  # 정책 하나를 '검색용 본문'으로 만드는 함수입니다 (벡터 DB에 저장할 글)
    parts = [  # 검색에 쓸 항목들을 (이름, 값) 쌍으로 모읍니다
        ("정책명", p.get("name")),  # 정책 이름
        ("분야", " / ".join(x for x in [p.get("category"), p.get("sub_category")] if x)),  # 대분류 / 중분류
        ("키워드", p.get("keywords")),  # 정책 키워드
        ("설명", p.get("summary")),  # 정책 설명
        ("지원 내용", p.get("support")),  # 지원 내용
        ("추가 자격", p.get("extra_qualification")),  # 추가 신청 자격
        ("소득 조건", p.get("income_text")),  # 소득 조건 설명
    ]
    return "\n".join(f"{k}: {clean(v)}" for k, v in parts if clean(v))[:3000]  # 내용 있는 항목만 '이름: 값' 줄로 합치고 3000자까지만 씁니다


JUDGE_SKIP = {"신청 방법", "심사 방법"}  # 자격 판단에서 빼는 항목입니다 (단, 아래 조건 단어가 있으면 그 칸은 남김)
JUDGE_KEEP_WORDS = re.compile(r"무주택|재학|졸업|소득|중위|거주|미혼|기혼|신혼|제외|불가|대상|자격")  # 신청·심사 방법 칸에 이 단어가 하나라도 있으면 자격 조건이 섞여 있을 수 있어 남깁니다


def judge_text(p: dict, with_documents: bool = False) -> str:  # 자격 판단용 본문입니다 (prompt_text에서 조건 단어 없는 신청·심사 방법과, 서류가 미리 정리됐으면 제출 서류 원문까지 뺌. 챗봇은 prompt_text 그대로)
    def keep(k, v) -> bool:  # 이 항목을 남길지
        if k == "제출 서류":  # 제출 서류 원문은
            return with_documents  # 서류가 미리 정리되지 않았을 때만 남깁니다
        if k in JUDGE_SKIP:  # 신청·심사 방법은
            return bool(JUDGE_KEEP_WORDS.search(clean(v)))  # 조건 단어가 있을 때만 남깁니다
        return True  # 나머지는 모두 남깁니다
    return _join([(k, v) for k, v in _parts(p) if keep(k, v)])  # 항목 단위로 뺍니다 (값 안에 줄바꿈이 있어도 통째로 빠짐)


def prompt_text(p: dict) -> str:  # 정책 하나를 '상담 AI에게 보여 줄 본문'으로 만드는 함수입니다 (모든 항목 + 신청 기간·담당 기관·링크)
    return _join(_parts(p) + _apply_parts(p))  # 자격 판단(judge_text)에는 신청 기간·담당 기관이 필요 없어서 상담 본문에만 붙입니다


APPLY_PERIOD_TEXT = {"0057002": "상시 모집", "0057003": "마감"}  # 온통청년 신청 기간 코드 (0057001은 기간을 정해 모집)


def _period(p: dict) -> str:  # 신청 기간을 글로 만듭니다 (예: '2026-03-02 ~ 2026-03-31', '상시 모집')
    code = p.get("apply_period_code")
    if code in APPLY_PERIOD_TEXT:
        return APPLY_PERIOD_TEXT[code]
    start, end = (str(p.get(k) or "")[:10] for k in ("apply_start", "apply_end"))  # 날짜만 (시간은 버림)
    if start or end:
        return f"{start or '?'} ~ {end or '?'}"
    return ""  # 모르면 비워 둡니다 (빈 항목은 본문에서 빠짐)


def _apply_parts(p: dict) -> list[tuple]:  # 신청 안내 항목입니다 (상담에서 '신청 기간은?', '어디에 물어봐요?'에 답하기 위함)
    org = " / ".join(dict.fromkeys(x for x in [p.get("supervising_org"), p.get("operating_org")] if x))  # 주관·운영 기관 (같으면 한 번만)
    return [
        ("신청 기간", _period(p)),
        ("담당 기관", org),
        ("신청 링크", p.get("apply_url") or p.get("ref_url")),
    ]


def _join(parts: list[tuple]) -> str:  # 항목들을 '- 이름: 값' 줄로 합칩니다
    return "\n".join(f"- {k}: {clean(v)[:800]}" for k, v in parts if clean(v))  # 내용 있는 항목만 (항목당 800자까지)


def _parts(p: dict) -> list[tuple]:  # 정책 하나를 (항목 이름, 값) 목록으로 만듭니다
    age = "제한 없음"  # 나이 조건 기본값입니다
    if p.get("min_age") or p.get("max_age"):  # 최소·최대 나이 중 하나라도 있으면
        age = f"{p.get('min_age') or '?'}세 ~ {p.get('max_age') or '?'}세"  # '19세 ~ 39세' 형태로 만듭니다
    parts = [  # Gemini가 판단할 때 볼 항목들을 모읍니다
        ("정책 번호", p.get("policy_id")),  # 정책 번호 (결과를 돌려줄 때 그대로 쓰게 함)
        ("정책명", p.get("name")),  # 정책 이름
        ("분야", " / ".join(x for x in [p.get("category"), p.get("sub_category")] if x)),  # 대분류 / 중분류
        ("설명", p.get("summary")),  # 정책 설명
        ("지원 내용", p.get("support")),  # 지원 내용
        ("나이", age),  # 나이 조건
        ("소득 조건", p.get("income_text")),  # 소득 조건 설명
        ("추가 신청 자격", p.get("extra_qualification")),  # 추가 신청 자격
        ("참여 제한 대상", p.get("excluded_targets")),  # 신청할 수 없는 대상
        ("제출 서류", p.get("documents_text")),  # 제출 서류 원문
        ("신청 방법", p.get("apply_method")),  # 신청 방법
        ("심사 방법", p.get("screening_method")),  # 심사 방법
        ("기타", p.get("etc")),  # 기타 안내
    ]
    return parts  # 항목 목록
