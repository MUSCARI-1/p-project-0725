import styles from "./Tabs.module.css";

// 필터 탭 (판정: 전체·가능·확인 필요·불가 / 분야 등)
// items: [{ value, label, count }]
// direction: "vertical"(웹 사이드바) | "horizontal"(가로 알약). 모바일에서는 항상 가로 스크롤.
export default function Tabs({
  items,
  value,
  onChange,
  direction = "horizontal",
  label,
  className,
}) {
  const classNames = [styles.root, styles[direction], className]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classNames} role="group" aria-label={label}>
      {items.map((item) => {
        const isSelected = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            className={`${styles.tab} ${isSelected ? styles.isSelected : ""}`}
            aria-pressed={isSelected}
            onClick={() => onChange?.(item.value)}
          >
            <span className={styles.label} data-label={item.label}>
              {item.label}
            </span>
            {item.count !== undefined && item.count !== null && (
              <span className={styles.count}>{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
