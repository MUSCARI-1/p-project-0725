import styles from "./NewBadge.module.css";

// 새로 등록된 정책 표시
export default function NewBadge({ className }) {
  return (
    <span className={[styles.badge, className].filter(Boolean).join(" ")}>
      NEW
    </span>
  );
}
