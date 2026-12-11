// 신청 기간 문자열("2026-01-01 ~ 2026-12-31")에서 마감일("2026-12-31")을 꺼낸다.
// 상시 모집이거나 형식이 다르면 null (없는 날짜를 만들어 내지 않는다)
export function getDeadlineDate(applyPeriod) {
  const match = /~\s*(\d{4}-\d{2}-\d{2})\s*$/.exec(applyPeriod ?? "");
  return match ? match[1] : null;
}
