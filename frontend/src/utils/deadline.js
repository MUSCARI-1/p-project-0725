// 신청 기간 문자열("2026-01-01 ~ 2026-12-31")에서 마감일("2026-12-31")을 꺼낸다.
// 상시 모집이거나 형식이 다르면 null (없는 날짜를 만들어 내지 않는다)
export function getDeadlineDate(applyPeriod) {
  const match = /~\s*(\d{4}-\d{2}-\d{2})\s*$/.exec(applyPeriod ?? "");
  return match ? match[1] : null;
}

// 마감이 아직 지나지 않은 정책 (days_left가 0 이상). 상시 모집(null)과 마감된 정책(음수)은 마감 알림 대상이 아니다.
// 마이페이지 마감 알림 화면과 홈 카드의 "마감 임박" 건수가 같은 기준을 쓴다
export const isUpcoming = (policy) =>
  typeof policy.days_left === "number" && policy.days_left >= 0;
