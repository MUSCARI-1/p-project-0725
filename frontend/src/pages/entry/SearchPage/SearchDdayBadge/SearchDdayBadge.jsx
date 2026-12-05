import { formatDday } from "../../../../utils/format.js";
import { SEARCH } from "../../../../utils/labels.js";
import styles from "./SearchDdayBadge.module.css";

// "마감 D-12", 상시·마감은 접두어 없이 "상시", "마감"
function toDdayText(daysLeft) {
  const text = formatDday(daysLeft);
  const isCountdown =
    daysLeft !== null && daysLeft !== undefined && daysLeft >= 0;
  return isCountdown ? `${SEARCH.card.ddayPrefix}${text}` : text;
}

// TODO: A 담당 DdayBadge로 교체
export default function SearchDdayBadge({ daysLeft }) {
  return <span className={styles.dday}>{toDdayText(daysLeft)}</span>;
}
