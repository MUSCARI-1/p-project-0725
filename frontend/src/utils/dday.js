import { formatDday } from "./format.js";

// 남은 일수(days_left)를 정책 카드·상세의 문구와 색 구분으로 바꾼다
// null: 상시 모집, 0: 오늘 마감, 음수: 이미 마감
// 글자는 utils/format.js의 formatDday를 쓰고, 여기서는 "마감"·"모집"을 붙이고 색 구분(tone)만 더한다
export function getDday(daysLeft) {
  const text = formatDday(daysLeft);
  if (daysLeft === null || daysLeft === undefined) {
    return { label: `${text} 모집`, tone: "always" };
  }
  if (daysLeft < 0) {
    return { label: text, tone: "closed" };
  }
  return { label: `마감 ${text}`, tone: "soon" };
}
