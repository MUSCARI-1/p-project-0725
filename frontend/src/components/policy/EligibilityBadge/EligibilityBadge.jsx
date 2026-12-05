import { ELIGIBILITY } from "../../../utils/labels.js";
import styles from "./EligibilityBadge.module.css";

// 판정 배지: 가능 · 확인 필요 · 불가
export default function EligibilityBadge({ value, className }) {
  const label = ELIGIBILITY[value];
  if (!label) return null;

  const classNames = [styles.badge, styles[value], className]
    .filter(Boolean)
    .join(" ");

  return <span className={classNames}>{label}</span>;
}
