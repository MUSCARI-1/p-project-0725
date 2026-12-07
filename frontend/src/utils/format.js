// 값을 화면에 보이는 문자열로 바꾸는 함수들

// 신청 종료일까지 남은 일수(days_left) → D-day 문구
// 양수: D-12 / 0: D-day / null(상시·종료일 없음): 상시 / 음수(이미 마감): 마감
export function formatDday(daysLeft) {
  if (daysLeft === null || daysLeft === undefined) return "상시";
  if (daysLeft < 0) return "마감";
  if (daysLeft === 0) return "D-day";
  return `D-${daysLeft}`;
}
