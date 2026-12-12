// 값을 화면에 보이는 문자열로 바꾸는 함수들

// 신청 종료일까지 남은 일수(days_left) → D-day 문구
// 양수: D-12 / 0: D-day / null(상시·종료일 없음): 상시 / 음수(이미 마감): 마감
export function formatDday(daysLeft) {
  if (daysLeft === null || daysLeft === undefined) return "상시";
  if (daysLeft < 0) return "마감";
  if (daysLeft === 0) return "D-day";
  return `D-${daysLeft}`;
}

// /api/meta의 정책 수를 100 단위로 반올림한다. (3,997 → 4,000)
// 숫자가 아니거나 50 미만이라 0이 되는 경우는 null을 돌려줘서, 호출하는 쪽이 기본값을 쓰게 한다.
export function roundPolicyCount(count) {
  if (typeof count !== "number" || !Number.isFinite(count)) return null;
  const rounded = Math.round(count / 100) * 100;
  return rounded > 0 ? rounded : null;
}

// 1000단위 쉼표 (4000 → "4,000")
export function formatCount(count) {
  return count.toLocaleString("ko-KR");
}

// 건수를 쉼표 문구로 바꾼다. 숫자가 아니면(값이 없음, 문자열 등) undefined를 돌려줘서 숫자 없이 보이게 한다.
export function toCountText(count) {
  if (typeof count !== "number" || !Number.isFinite(count)) return undefined;
  return formatCount(count);
}
