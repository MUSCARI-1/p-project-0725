import { Link } from "react-router-dom";
import SectionHeader from "../../ui/SectionHeader";
import SectionState from "../SectionState";
import { HOME } from "../../../utils/labels.js";
import { CATEGORY_ICONS } from "./icons.jsx";
import styles from "./CategoryGrid.module.css";

// status: "loading" | "error" | "success", counts: { 분야이름: 건수 }
// getTo(분야이름): 이동 주소 (연결은 3단계, 지금은 "#")
export default function CategoryGrid({
  status,
  counts,
  onRetry,
  getTo = () => "#",
}) {
  const { title, items, count, empty } = HOME.categories;
  const isEmpty =
    status === "success" && (!counts || Object.keys(counts).length === 0);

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
          return (
            <li key={key}>
              <Link to={getTo(key)} className={styles.card}>
                <span className={styles.tagline}>{tagline}</span>
                <span className={styles.name}>{key}</span>
                <span className={styles.count}>{count((counts[key] ?? 0).toLocaleString("ko-KR"))}</span>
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
