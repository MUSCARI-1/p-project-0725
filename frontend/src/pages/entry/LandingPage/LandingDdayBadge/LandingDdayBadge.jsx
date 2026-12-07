import styles from "./LandingDdayBadge.module.css";

// text: "마감 D-12" 같이 이미 만든 문구 (Figma 고정값)
// TODO: A 담당 DdayBadge로 교체
export default function LandingDdayBadge({ text }) {
  return <span className={styles.dday}>{text}</span>;
}
