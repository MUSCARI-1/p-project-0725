import { Plus, X } from "lucide-react";
import styles from "./ConditionChips.module.css";

// "AI가 이해한 내 조건" 칩 목록
// items: [{ key, label }], onRemove(key), onAdd()
export default function ConditionChips({
  label = "AI가 이해한 내 조건",
  items = [],
  onRemove,
  onAdd,
  addLabel = "조건 추가",
  className,
}) {
  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")}>
      {label && <p className={styles.label}>{label}</p>}
      <ul className={styles.chips}>
        {items.map((item) => (
          <li
            key={item.key}
            className={`${styles.chip} ${onRemove ? "" : styles.isStatic}`}
          >
            <span className={styles.text}>{item.label}</span>
            {onRemove && (
              <button
                type="button"
                className={styles.remove}
                aria-label={`${item.label} 조건 지우기`}
                onClick={() => onRemove(item.key)}
              >
                <X aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
        {onAdd && (
          <li>
            <button type="button" className={styles.add} onClick={onAdd}>
              <Plus aria-hidden="true" />
              {addLabel}
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}
