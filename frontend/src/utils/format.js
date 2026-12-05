// 남은 일수(days_left)를 화면 문구로 바꾼다
// null: 상시 모집, 0: 오늘 마감, 음수: 이미 마감
export function formatDday(daysLeft) {
  if (daysLeft === null || daysLeft === undefined) {
    return { label: "상시 모집", tone: "always" };
  }
  if (daysLeft < 0) {
    return { label: "마감", tone: "closed" };
  }
  if (daysLeft === 0) {
    return { label: "마감 D-day", tone: "soon" };
  }
  return { label: `마감 D-${daysLeft}`, tone: "soon" };
}

// 만 원 단위 숫자를 "3,600만 원"으로
export function formatManwon(value) {
  if (value === null || value === undefined || value === "") return "";
  return `${Number(value).toLocaleString("ko-KR")}만 원`;
}
