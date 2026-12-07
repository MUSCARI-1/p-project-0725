// 남은 일수(days_left)를 화면 문구와 색 구분으로 바꾼다
// null: 상시 모집, 0: 오늘 마감, 음수: 이미 마감
// 글자 규칙은 utils/format.js의 formatDday(B 담당)와 같다. 여기는 색 구분(tone)이 더 필요해서 따로 둔다.
// TODO: format.js가 main에 들어오면 label은 formatDday를 불러 쓰게 정리
export function getDday(daysLeft) {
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
