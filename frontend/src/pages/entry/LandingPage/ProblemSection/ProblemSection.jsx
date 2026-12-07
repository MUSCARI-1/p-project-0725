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

// 정책 수가 들어가는 문구는 함수라서 값을 넣어 문자열로 바꿈
const resolve = (text, policyCountText) =>
  typeof text === "function" ? text(policyCountText) : text;

// 왜 1934일까요: 카드 3개
// policyCountText: "약 4,000건" 같이 이미 만든 정책 수 문구
export default function ProblemSection({ policyCountText }) {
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
                <p className={styles.big}>{resolve(card.big, policyCountText)}</p>
                <h3 className={styles.title}>{card.title}</h3>
                <p className={styles.description}>{resolve(card.description, policyCountText)}</p>
              </li>
            );
          })}
        </ul>
      </PageContainer>
    </section>
  );
}
