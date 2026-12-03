from app.services import codes, rules

ANNUAL = codes.INCOME_ANNUAL


def test_income_detail_marks_estimate():
    # 연소득을 직접 입력한 경우
    entered = rules.check_income(3600, ANNUAL, None, 6000, "", False)
    assert entered["result"] == "met"
    assert "입력 연소득 3,600만원" in entered["detail"]

    # 월 소득을 12배 한 값이면 확정처럼 보이지 않게 '추정'이라고 밝힌다
    estimated = rules.check_income(3600, ANNUAL, None, 6000, "", True)
    assert estimated["result"] == "met"
    assert "추정 연소득 3,600만원 (월 300만원 기준)" in estimated["detail"]


def test_income_unmet_and_unknown():
    over = rules.check_income(7000, ANNUAL, None, 6000, "", True)
    assert over["result"] == "unmet"
    assert "추정" in over["detail"]

    assert rules.check_income(None, ANNUAL, None, 6000, "", False)["result"] == "unknown"
    assert rules.check_income(3000, codes.INCOME_ANY, None, None, "", False)["result"] == "met"
