import { Bookmark } from "lucide-react";
import styles from "./SaveButton.module.css";

// 관심 정책 저장 아이콘 버튼 (44×44)
export default function SaveButton({ isSaved = false, onToggle, policyName }) {
  const label = isSaved
    ? `${policyName ?? "이 정책"} 저장 취소`
    : `${policyName ?? "이 정책"} 관심 정책에 저장`;

  return (
    <button
      type="button"
      className={`${styles.button} ${isSaved ? styles.isSaved : ""}`}
      aria-pressed={isSaved}
      aria-label={label}
      onClick={onToggle}
    >
      <Bookmark aria-hidden="true" fill={isSaved ? "currentColor" : "none"} />
    </button>
  );
}
