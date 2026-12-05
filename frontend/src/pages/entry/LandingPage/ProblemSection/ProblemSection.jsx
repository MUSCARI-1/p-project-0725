import { CalendarClock, Files, SlidersHorizontal } from "lucide-react";
import PageContainer from "../../../../components/layout/PageContainer";
import { LANDING } from "../../../../utils/labels.js";
import LandingSectionHeader from "../LandingSectionHeader";
import styles from "./ProblemSection.module.css";

// LANDING.problem.cards의 key와 짝
const ICONS = {
  many: Files,
  different: SlidersHorizontal,
  deadline: CalendarClock,
};

// 왜 1934일까요: 카드 3개
export default function ProblemSection() {
  const { problem } = LANDING;

  return (
    <section>
      <PageContainer as="div" className={styles.inner}>
        <LandingSectionHeader
          eyebrow={problem.eyebrow}
          titleLines={problem.titleLines}
        />
        <ul className={styles.list}>
          {problem.cards.map((card) => {
            const Icon = ICONS[card.key];
            return (
              <li key={card.key} className={styles.card}>
                <span className={styles.iconBox} aria-hidden="true">
                  <Icon className={styles.icon} />
                </span>
                <p className={styles.big}>{card.big}</p>
                <h3 className={styles.title}>{card.title}</h3>
                <p className={styles.description}>{card.description}</p>
              </li>
            );
          })}
        </ul>
      </PageContainer>
    </section>
  );
}
