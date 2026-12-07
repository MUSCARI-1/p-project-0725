import styles from "./LandingConditionChips.module.css";

// items: 조건 문자열 배열 (AI가 이해한 조건)
// TODO: A 담당 ConditionChips로 교체
export default function LandingConditionChips({ items }) {
  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item} className={styles.chip}>
          {item}
        </li>
      ))}
    </ul>
  );
}
