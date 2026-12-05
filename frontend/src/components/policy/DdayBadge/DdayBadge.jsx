import { formatDday } from "../../../utils/format.js";
import styles from "./DdayBadge.module.css";

// 마감 표시: days_left 값으로 "마감 D-12" · "마감 D-day" · "상시 모집" · "마감"
export default function DdayBadge({ daysLeft, className }) {
  const { label, tone } = formatDday(daysLeft);
  const classNames = [styles.dday, styles[tone], className]
    .filter(Boolean)
    .join(" ");

  return <span className={classNames}>{label}</span>;
}
