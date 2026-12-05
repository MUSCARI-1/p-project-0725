// 질문에서 소득 금액을 찾는다. 예: "월 80만 원 정도예요", "연봉 2,400만원"
// 못 찾으면 null. 단위가 없으면 월로 본다(알바 소득은 대개 월 단위로 말함).
export function detectIncome(text) {
  const match = text.match(/(월|연|연봉|한\s*달)?\s*(?:에\s*)?(\d[\d,]*)\s*만\s*원/);
  if (!match) return null;
  const amount = match[2].replace(/,/g, "");
  const isYear = match[1] && match[1].startsWith("연");
  return { mode: isYear ? "year" : "month", amount };
}

// 정책을 골랐을 때 / 안 골랐을 때 추천 질문
export const POLICY_SUGGESTIONS = [
  "신청 기간은 언제예요?",
  "필요한 서류는요?",
  "다른 정책과 같이 받을 수 있나요?",
];

export const GENERAL_SUGGESTIONS = [
  "월세 지원 정책 뭐 있어요?",
  "알바하면서 받을 수 있는 지원은요?",
  "취업 준비 중인데 받을 수 있는 지원은요?",
];

// 같은 정책·같은 문장의 근거는 한 번만
export function uniqueSources(sources = []) {
  const seen = new Set();
  return sources.filter((source) => {
    const key = `${source.policy_id}|${source.text}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
