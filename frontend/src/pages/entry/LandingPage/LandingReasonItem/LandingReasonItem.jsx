import { Check } from "lucide-react";
import styles from "./LandingReasonItem.module.css";

// 조건 하나를 충족했다는 근거 한 줄
// TODO: A 담당 ReasonItem으로 교체
export default function LandingReasonItem({ children }) {
  return (
    <p className={styles.item}>
      <span className={styles.mark} aria-hidden="true">
        <Check size={12} strokeWidth={3} />
      </span>
      {children}
    </p>
  );
}
