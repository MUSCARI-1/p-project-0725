// 신청 기간 문자열("2026-01-01 ~ 2026-12-31")에서 마감일("2026-12-31")을 꺼낸다.
// 상시 모집이거나 형식이 다르면 null (없는 날짜를 만들어 내지 않는다)
export function getDeadlineDate(applyPeriod) {
  const match = /~\s*(\d{4}-\d{2}-\d{2})\s*$/.exec(applyPeriod ?? "");
  return match ? match[1] : null;
}

// "마감 임박"으로 보는 남은 일수의 끝값. 오늘(0일)부터 이 값까지가 마감 임박이다
export const DEADLINE_SOON_DAYS = 30;

// 마감 임박 정책: days_left가 0 이상 DEADLINE_SOON_DAYS 이하.
// 상시 모집(null)과 마감된 정책(음수), 마감이 한참 남은 정책은 세지 않는다.
// 홈 카드 건수, 마이페이지 요약·메뉴 건수, 마감 임박 목록이 모두 이 기준을 쓴다
export const isDeadlineSoon = (policy) =>
  typeof policy.days_left === "number" &&
  policy.days_left >= 0 &&
  policy.days_left <= DEADLINE_SOON_DAYS;
