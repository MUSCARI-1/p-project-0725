import { Check, X } from "lucide-react";
import { REASON_RESULT } from "../../../utils/labels.js";
import styles from "./ReasonItem.module.css";

// 판단 근거 한 줄. <ul> 안에서 쓴다.
// result: met(✓) · unknown(?) · unmet(×)
// variant: "compact"(카드) · "detailed"(상세: 굵은 제목 + 아래 설명)
export default function ReasonItem({
  result = "unknown",
  text,
  detail,
  variant = "compact",
  className,
}) {
  const classNames = [styles.item, styles[variant], className]
    .filter(Boolean)
    .join(" ");

  return (
    <li className={classNames}>
      <span className={`${styles.icon} ${styles[result]}`} aria-hidden="true">
        {result === "met" && <Check strokeWidth={3} />}
        {result === "unmet" && <X strokeWidth={3} />}
        {result === "unknown" && "?"}
      </span>
      <span className={styles.body}>
        <span className={styles.srOnly}>{REASON_RESULT[result]}: </span>
        <span className={styles.text}>{text}</span>
        {variant === "detailed" && detail && (
          <span className={styles.detail}>{detail}</span>
        )}
      </span>
    </li>
  );
}
