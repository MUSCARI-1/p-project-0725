import {
  MessageSquareText,
  Scale,
  FileSearch,
  SendHorizontal,
} from "lucide-react";
import PageContainer from "../../../../components/layout/PageContainer";
import { LANDING } from "../../../../utils/labels.js";
import LandingSectionHeader from "../LandingSectionHeader";
import styles from "./StepsSection.module.css";

// LANDING.steps.items의 key와 짝
const ICONS = {
  write: MessageSquareText,
  judge: Scale,
  result: FileSearch,
  apply: SendHorizontal,
};

// 이렇게 찾아 드려요: 1~4단계 카드
// titleRef: 「04」 큰 제목을 가리키는 ref (히어로의 "어떻게 찾아 주나요?"가 여기로 이동)
export default function StepsSection({ titleRef }) {
  const { steps } = LANDING;

  return (
    <section className={styles.root}>
      <PageContainer as="div" className={styles.inner}>
        <LandingSectionHeader
          eyebrow={steps.eyebrow}
          titleLines={[steps.title]}
          titleRef={titleRef}
        />
        <ol className={styles.list}>
          {steps.items.map((step, index) => {
            const Icon = ICONS[step.key];
            return (
              <li key={step.key} className={styles.card}>
                <div className={styles.head}>
                  <span className={styles.number}>{index + 1}</span>
                  <span className={styles.iconBox} aria-hidden="true">
                    <Icon className={styles.icon} />
                  </span>
                </div>
                <h3 className={styles.title}>{step.title}</h3>
                <p className={styles.description}>{step.description}</p>
                <p className={styles.screen}>{step.screen}</p>
              </li>
            );
          })}
        </ol>
      </PageContainer>
    </section>
  );
}
