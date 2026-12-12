import { useId, useState } from "react";
import { ChevronDown, Trash2 } from "lucide-react";
import styles from "./ChatHistory.module.css";

// 지난 대화 목록 (웹: 왼쪽에 늘 펼쳐 둠, 모바일: "지난 대화" 버튼으로 펼침)
// items: [{ id, title, meta, isActive }]
// onOpen(item), onDelete(item)
// note: 목록 아래 안내 (대화 저장 상태 등)
export default function ChatHistory({ items, onOpen, onDelete, note }) {
  const [isOpen, setIsOpen] = useState(false);
  const listId = useId();

  return (
    <nav className={styles.history} aria-labelledby={`${listId}-title`}>
      <h2 id={`${listId}-title`} className={styles.heading}>
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={isOpen}
          aria-controls={listId}
          onClick={() => setIsOpen((value) => !value)}
        >
          지난 대화
          {items.length > 0 && (
            <span className={styles.count}>{items.length}</span>
          )}
          <ChevronDown
            className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ""}`}
            size={16}
            aria-hidden="true"
          />
        </button>
        <span className={styles.headingText}>지난 대화</span>
      </h2>

      <div
        id={listId}
        className={`${styles.body} ${isOpen ? styles.bodyOpen : ""}`}
      >
        {items.length === 0 ? (
          <p className={styles.empty}>아직 나눈 대화가 없어요.</p>
        ) : (
          <ul className={styles.list}>
            {items.map((item) => (
              <li
                key={item.id}
                className={`${styles.item} ${item.isActive ? styles.active : ""}`}
              >
                <button
                  type="button"
                  className={styles.open}
                  aria-current={item.isActive ? "true" : undefined}
                  onClick={() => {
                    setIsOpen(false);
                    onOpen(item);
                  }}
                >
                  <span className={styles.title}>{item.title}</span>
                  {item.meta && (
                    <span className={styles.meta}>{item.meta}</span>
                  )}
                </button>
                <button
                  type="button"
                  className={styles.delete}
                  aria-label={`"${item.title}" 대화 지우기`}
                  onClick={() => onDelete(item)}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {note && <div className={styles.note}>{note}</div>}
      </div>
    </nav>
  );
}

// "질문 3개 · 12월 11일"
export function historyMeta(questionCount, updatedAt) {
  const parts = [];
  if (questionCount > 0) parts.push(`질문 ${questionCount}개`);
  const date = updatedAt ? new Date(updatedAt) : null;
  if (date && !Number.isNaN(date.getTime())) {
    parts.push(`${date.getMonth() + 1}월 ${date.getDate()}일`);
  }
  return parts.join(" · ");
}
