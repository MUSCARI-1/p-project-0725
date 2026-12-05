import { SEARCH } from "../../../../utils/labels.js";
import styles from "./SearchSortSelect.module.css";

// TODO: A 담당 SortSelect로 교체 (지금은 모양만)
export default function SearchSortSelect({ selectedLabel }) {
  return (
    <button
      type="button"
      className={styles.select}
      aria-haspopup="listbox"
      aria-label={`${SEARCH.sort.label}: ${selectedLabel}`}
    >
      <span className={styles.value}>{selectedLabel}</span>
      <span className={styles.arrow} aria-hidden="true">
        ▾
      </span>
    </button>
  );
}
