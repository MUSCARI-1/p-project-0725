// 소득 입력값({ mode, amount }) → 추천 요청 바디 필드
// mode: "month" | "year" | "unknown", amount: 만 원 단위 문자열
// 백엔드 합의: 월이면 ×12 하고 income_is_estimated: true, 모름이면 annual_income을 비운다
export function toIncomePayload({ mode, amount }) {
  const number = Number(String(amount ?? "").replace(/[^0-9]/g, ""));
  if (mode === "unknown" || !number) {
    return { annual_income: null, income_is_estimated: false };
  }
  if (mode === "month") {
    return { annual_income: number * 12, income_is_estimated: true };
  }
  return { annual_income: number, income_is_estimated: false };
}

// 조건 칩 등에 쓰는 짧은 문구. 예: "추정 연소득 3,600만 원", "소득 모름"
export function formatIncome({ mode, amount }) {
  const { annual_income: annual } = toIncomePayload({ mode, amount });
  if (annual === null) return "소득 모름";
  const text = `${annual.toLocaleString("ko-KR")}만 원`;
  return mode === "month" ? `추정 연소득 ${text}` : `연소득 ${text}`;
}
