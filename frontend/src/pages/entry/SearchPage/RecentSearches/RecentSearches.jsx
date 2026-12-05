import { SEARCH } from "../../../../utils/labels.js";
import styles from "./RecentSearches.module.css";

// terms: 최근 검색어 문자열 배열
// 검색어 누르기, 지우기 동작은 3단계에서 연결한다 (지금은 모양만)
export default function RecentSearches({ terms }) {
  const { title, remove } = SEARCH.recent;

  return (
    <section className={styles.card}>
      <h2 className={styles.title}>{title}</h2>
      <ul className={styles.list}>
        {terms.map((term) => (
          <li key={term} className={styles.chip}>
            <span className={styles.term}>{term}</span>
            <button
              type="button"
              className={styles.remove}
              aria-label={remove(term)}
            >
              <span aria-hidden="true">×</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
