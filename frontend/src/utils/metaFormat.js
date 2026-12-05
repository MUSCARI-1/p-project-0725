// /api/meta 값을 화면에 보여 줄 모양으로 바꾸는 함수들

// 정책 수를 100 단위로 반올림한다. (3,997 → 4,000)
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
