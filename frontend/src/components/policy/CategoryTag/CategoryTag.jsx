import styles from "./CategoryTag.module.css";

// 분야 태그: 일자리 · 주거 · 교육 · 금융·복지·문화 · 참여·기반
export default function CategoryTag({ category, className }) {
  if (!category) return null;
  return (
    <span className={[styles.tag, className].filter(Boolean).join(" ")}>
      {category}
    </span>
  );
}
