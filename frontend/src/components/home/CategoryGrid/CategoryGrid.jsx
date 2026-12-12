import { Link } from "react-router-dom";
import SectionHeader from "../../ui/SectionHeader";
import SectionState from "../SectionState";
import { HOME } from "../../../utils/labels.js";
import { toCountText } from "../../../utils/format.js";
import { CATEGORY_ICONS } from "./icons.jsx";
import styles from "./CategoryGrid.module.css";

// status: "loading" | "error" | "success", counts: { 분야이름: 건수 }
// getTo(분야이름): 분야 카드를 눌렀을 때 이동할 주소
export default function CategoryGrid({
  status,
  counts,
  onRetry,
  getTo = () => "#",
}) {
  const { title, items, count, empty } = HOME.categories;
  // counts가 { 분야이름: 건수 } 모양이 아니면(없음, 문자열·배열 등) 비어 있는 것으로 본다
  const hasCounts =
    counts !== null &&
    typeof counts === "object" &&
    !Array.isArray(counts) &&
    Object.keys(counts).length > 0;
  const isEmpty = status === "success" && !hasCounts;

  if (status !== "success" || isEmpty) {
    return (
      <section className={styles.root}>
        <SectionHeader title={title} />
        <SectionState
          status={isEmpty ? "empty" : status}
          onRetry={onRetry}
          emptyTitle={empty.title}
          emptyDescription={empty.description}
        />
      </section>
    );
  }

  return (
    <section className={styles.root}>
      <SectionHeader title={title} />
      <ul className={styles.list}>
        {items.map(({ key, tagline }) => {
          const Icon = CATEGORY_ICONS[key];
          // 건수가 없거나 숫자가 아니면 그 분야는 건수만 숨긴다
          const countText = toCountText(counts[key]);
          return (
            <li key={key}>
              <Link to={getTo(key)} className={styles.card}>
                <span className={styles.tagline}>{tagline}</span>
                <span className={styles.name}>{key}</span>
                {countText !== undefined && (
                  <span className={styles.count}>{count(countText)}</span>
                )}
                <span className={styles.iconBox}>
                  <Icon className={styles.icon} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
