# Gemini에 보내기 전에 글 속 개인정보(형식이 정해진 것만)를 가리는 파일입니다
# 가리는 것: 휴대폰·전화번호, 이메일, 주민등록번호 모양의 숫자
# 가리지 않는 것: 이름·주소 (코드로 정확히 찾기 어렵고, 지역은 정책 찾기에 필요함), 소득 같은 금액·날짜·나이
from __future__ import annotations  # 타입 표시를 최신 문법으로 쓰기 위한 코드입니다

import re  # 개인정보 모양을 찾기 위한 모듈입니다

PATTERNS = [  # (찾을 모양, 바꿀 글) 순서가 중요합니다 (주민번호를 전화번호보다 먼저)
    (re.compile(r"(?<!\d)\d{6}\s*-\s*[1-8]\d{6}(?!\d)"), "[주민번호]"),  # 990512-1234567
    (re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+"), "[이메일]"),  # 영문·숫자만 (\w는 한글도 잡아서 'abc@gmail.com이에요'의 '이에요'까지 지웠음)  # abc@gmail.com
    (re.compile(r"(?<!\d)01[016789][\s.-]?\d{3,4}[\s.-]?\d{4}(?!\d)"), "[전화번호]"),  # 010-1234-5678, 01012345678
    (re.compile(r"(?<!\d)0(2|[3-6][1-5])[\s.)-]\s*\d{3,4}[\s.-]\d{4}(?!\d)"), "[전화번호]"),  # 02-123-4567, 031-123-4567 (구분 기호가 있을 때만, 금액·날짜와 헷갈리지 않게)
]


def mask(text: str | None) -> str:  # 글 속 개인정보를 가린 글을 돌려줍니다
    if not text:
        return text or ""
    for rx, label in PATTERNS:
        text = rx.sub(label, text)
    return text


def mask_history(history: list[dict] | None) -> list[dict]:  # 챗봇 이전 대화의 사용자 말도 가립니다
    return [{**h, "content": mask(h.get("content", ""))} if isinstance(h, dict) else h for h in (history or [])]
