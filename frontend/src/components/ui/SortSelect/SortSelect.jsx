import { useId } from "react";
import { ChevronDown } from "lucide-react";
import styles from "./SortSelect.module.css";

// 정렬 선택 (네이티브 select)
// options: [{ value, label }]
export default function SortSelect({
  label = "정렬",
  options,
  value,
  onChange,
  className,
}) {
  const id = useId();

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={styles.control}>
        <select
          id={id}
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
        <ChevronDown className={styles.icon} aria-hidden="true" />
      </div>
    </div>
  );
}
