# 개인정보 가리기 테스트입니다 (실행: python -m ai.eval.privacy_eval, Gemini를 부르지 않아 비용 없음)
from ..privacy import mask

# (글, 가린 뒤에 있어야 할 것, 가린 뒤에 없어야 할 것)
CASES = [
    ("연락은 010-1234-5678로 주세요", "[전화번호]", "1234"),
    ("01012345678 이에요", "[전화번호]", "5678"),
    ("메일 jangbin.cho@gachon.ac.kr", "[이메일]", "@"),
    ("메일은 abc@gmail.com이에요", "[이메일]이에요", "@"),  # 이메일 뒤 한글은 지우지 않는지
    ("990512-1234567", "[주민번호]", "1234567"),
    ("집 전화 031-123-4567", "[전화번호]", "4567"),
    ("월 60만 원 벌어", "60만 원", "["),
    ("2026-03-30까지 신청", "2026-03-30", "["),
    ("1인가구 월 3,342,668원 이하", "3,342,668원", "["),
    ("23살이고 성남시 분당구 살아", "성남시 분당구", "["),
    ("연봉 3,000만 원", "3,000만 원", "["),
]


def main() -> None:
    ok = 0
    for text, keep, gone in CASES:
        out = mask(text)
        passed = keep in out and gone not in out
        ok += passed
        print(f"{'✅' if passed else '❌'} {text} → {out}")
    print(f"\n개인정보 가리기 {ok}/{len(CASES)}")


if __name__ == "__main__":
    main()
