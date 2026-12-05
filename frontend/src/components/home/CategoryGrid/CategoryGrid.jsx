import { Link } from "react-router-dom";
import SectionHeader from "../../ui/SectionHeader";
import { HOME } from "../../../utils/labels.js";
import { CATEGORY_ICONS } from "./icons.jsx";
import styles from "./CategoryGrid.module.css";

// counts: { 분야이름: 건수 }, getTo(분야이름): 이동 주소 (연결은 3단계, 지금은 "#")
export default function CategoryGrid({ counts, getTo = () => "#" }) {
  const { title, items, count } = HOME.categories;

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
                <span className={styles.count}>{count(counts[key])}</span>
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
