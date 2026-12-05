import { Link } from "react-router-dom";
import { SEARCH } from "../../../../utils/labels.js";
import { ROUTES } from "../../../../utils/routes.js";
import styles from "./RecentSearches.module.css";

// terms: 최근 검색어 문자열 배열 (없으면 카드를 그리지 않는다)
// onSelect(term): 칩을 눌렀을 때 (목록 맨 앞으로 올리기), onRemove(term): ✕를 눌렀을 때
export default function RecentSearches({ terms, onSelect, onRemove }) {
  const { title, remove } = SEARCH.recent;

  if (terms.length === 0) return null;

  return (
    <section className={styles.card}>
      <h2 className={styles.title}>{title}</h2>
      <ul className={styles.list}>
        {terms.map((term) => (
          <li key={term} className={styles.chip}>
            <Link
              to={ROUTES.searchByQuery(term)}
              className={styles.term}
              onClick={() => onSelect?.(term)}
            >
              {term}
            </Link>
            <button
              type="button"
              className={styles.remove}
              aria-label={remove(term)}
              onClick={() => onRemove?.(term)}
            >
              <span aria-hidden="true">×</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
