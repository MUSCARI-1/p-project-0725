import { useId } from "react";
import { SEARCH } from "../../../../utils/labels.js";
import styles from "./SearchSortSelect.module.css";

// options: { value, label }[], value: 선택된 정렬, onChange(value)
// 네이티브 select라 키보드·스크린리더 조작이 그대로 된다
// TODO: A 담당 SortSelect로 교체
export default function SearchSortSelect({ options, value, onChange }) {
  const selectId = useId();

  return (
    <div className={styles.root}>
      <label htmlFor={selectId} className={styles.srOnly}>
        {SEARCH.sort.label}
      </label>
      <select
        id={selectId}
        className={styles.select}
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span className={styles.arrow} aria-hidden="true">
        ▾
      </span>
    </div>
  );
}
