import { Briefcase, GraduationCap, House, Landmark, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import PageContainer from "../../../../components/layout/PageContainer";
import { LANDING } from "../../../../utils/labels.js";
import { ROUTES } from "../../../../utils/routes.js";
import LandingSectionHeader from "../LandingSectionHeader";
import styles from "./NameMeaningSection.module.css";

// LANDING.meaning.categories 순서와 같다
const CATEGORY_ICONS = [Briefcase, House, GraduationCap, Wallet, Landmark];

// 이름에 담긴 뜻: 19 ─ 34, 분야 5개 (카드를 누르면 그 분야의 검색 결과로 이동)
export default function NameMeaningSection() {
  const { meaning } = LANDING;

  return (
    <section className={styles.root}>
      <PageContainer as="div" className={styles.inner}>
        <LandingSectionHeader
          eyebrow={meaning.eyebrow}
          titleLines={[meaning.title]}
        />

        <div className={styles.range}>
          <p className={styles.age}>
            <span className={styles.number}>{meaning.startNumber}</span>
            <span className={styles.ageCaption}>{meaning.startCaption}</span>
          </p>
          <div className={styles.line}>
            <span className={styles.bar} aria-hidden="true" />
            <span className={styles.lineCaption}>{meaning.rangeCaption}</span>
          </div>
          <p className={styles.age}>
            <span className={styles.number}>{meaning.endNumber}</span>
            <span className={styles.ageCaption}>{meaning.endCaption}</span>
          </p>
        </div>

        <p className={styles.description}>
          {meaning.descriptionLines.map((line) => (
            <span key={line} className={styles.descriptionLine}>
              {line}{" "}
            </span>
          ))}
        </p>
        <p className={styles.note}>{meaning.note}</p>

        <p className={styles.categoriesLead}>{meaning.categoriesLead}</p>
        <ul className={styles.categories}>
          {meaning.categories.map((name, index) => {
            const Icon = CATEGORY_ICONS[index];
            return (
              <li key={name}>
                <Link
                  to={ROUTES.searchByCategory(name)}
                  className={styles.category}
                >
                  <Icon className={styles.categoryIcon} aria-hidden="true" />
                  <span className={styles.categoryName}>{name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </PageContainer>
    </section>
  );
}
