import { useId } from "react";
import styles from "./ChipSelect.module.css";

export default function ChipSelect({
  options,
  value,
  onChange,
  multiple = false,
  label,
  disabled,
  className,
}) {
  const labelId = useId();

  const isSelected = (optionValue) =>
    multiple ? value.includes(optionValue) : value === optionValue;

  const handleClick = (optionValue) => {
    if (!multiple) {
      // 이미 선택된 칩을 다시 누르면 아무 일도 안 일어남
      if (value === optionValue) return;
      onChange?.(optionValue);
      return;
    }

    const next = value.includes(optionValue)
      ? value.filter((v) => v !== optionValue)
      : [...value, optionValue];
    // options 순서대로 정렬해서 넘김
    onChange?.(options.map((o) => o.value).filter((v) => next.includes(v)));
  };

  const rootClassNames = [styles.root, className].filter(Boolean).join(" ");

  return (
    <div className={rootClassNames}>
      {label && (
        <p id={labelId} className={styles.label}>
          {label}
        </p>
      )}
      <div
        role="group"
        aria-labelledby={label ? labelId : undefined}
        className={styles.chips}
      >
        {options.map((option) => {
          const selected = isSelected(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              disabled={disabled}
              className={`${styles.chip} ${selected ? styles.isSelected : ""}`}
              onClick={() => handleClick(option.value)}
            >
              <span className={styles.text} data-label={option.label}>
                {option.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
