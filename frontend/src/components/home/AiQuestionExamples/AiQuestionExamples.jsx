import { Link } from "react-router-dom";
import SectionHeader from "../../ui/SectionHeader";
import { HOME } from "../../../utils/labels.js";
import styles from "./AiQuestionExamples.module.css";

// chatTo: AI 상담 이동 연결은 3단계, 지금은 "#"
export default function AiQuestionExamples({ chatTo = "#" }) {
  const { title, more, exampleLabel, examples } = HOME.ai;

  return (
    <section className={styles.root}>
      {/* 웹: 제목 + AI 상담 시작 / 모바일: 제목만 */}
      <div className={styles.webOnly}>
        <SectionHeader title={title} moreHref={chatTo} moreLabel={more} />
      </div>
      <div className={styles.mobileOnly}>
        <SectionHeader title={title} />
      </div>

      <ul className={styles.list}>
        {examples.map(({ question, answer }) => (
          <li key={question}>
            <Link to={chatTo} className={styles.card}>
              <span className={styles.label}>
                <span className={styles.q} aria-hidden="true">
                  Q
                </span>
                <span className={styles.labelText}>{exampleLabel}</span>
              </span>
              <span className={styles.question}>{question}</span>
              <span className={styles.answer}>{answer}</span>
              <span className={styles.chevron} aria-hidden="true">
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
