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

// 질문에서 소득 금액을 찾는다. 예: "월 80만 원 정도예요", "연봉 2,400만원"
// 못 찾으면 null. 단위가 없으면 월로 본다(알바 소득은 대개 월 단위로 말함).
export function detectIncome(text) {
  const match = text.match(
    /(월|연|연봉|한\s*달)?\s*(?:에\s*)?(\d[\d,]*)\s*만\s*원/,
  );
  if (!match) return null;
  const amount = match[2].replace(/,/g, "");
  const isYear = match[1] && match[1].startsWith("연");
  return { mode: isYear ? "year" : "month", amount };
}
