import PageContainer from "../../../../components/layout/PageContainer";
import Toggle from "../../../../components/ui/Toggle";
import { LANDING } from "../../../../utils/labels.js";
import LandingSectionHeader from "../LandingSectionHeader";
import LandingEligibilityBadge from "../LandingEligibilityBadge";
import styles from "./FeaturesSection.module.css";

// 카드마다 위쪽 미리보기 그림. LANDING.features.items의 key와 짝
function Preview({ type }) {
  const { features } = LANDING;

  if (type === "reason") {
    return (
      <p className={styles.reasonText}>
        {features.reasonLead}
        <mark className={styles.quote}>{features.reasonQuote}</mark>
      </p>
    );
  }

  if (type === "check") {
    return (
      <>
        <LandingEligibilityBadge status="eligible" />
        <LandingEligibilityBadge status="check" />
        <LandingEligibilityBadge status="ineligible" />
      </>
    );
  }

  if (type === "chat") {
    return <p className={styles.question}>{features.question}</p>;
  }

  return (
    <>
      {/* 모양만 있는 예시 (누르면 켜지고 꺼지는 동작은 없음) */}
      <Toggle checked aria-label={features.alarmToggle} />
      {features.alarmDays.map((day, index) => (
        <span
          key={day}
          className={`${styles.day} ${index === 2 ? styles.dayOff : ""}`}
        >
          {day}
        </span>
      ))}
    </>
  );
}

// 1934만의 특징: 카드 4개
export default function FeaturesSection() {
  const { features } = LANDING;

  return (
    <section>
      <PageContainer as="div" className={styles.inner}>
        <LandingSectionHeader
          eyebrow={features.eyebrow}
          titleLines={[features.title]}
        />
        <ul className={styles.list}>
          {features.items.map((item) => (
            <li key={item.key} className={styles.card}>
              <div className={styles.preview} aria-hidden="true">
                <Preview type={item.key} />
              </div>
              <h3 className={styles.title}>{item.title}</h3>
              <p className={styles.description}>{item.description}</p>
            </li>
          ))}
        </ul>
      </PageContainer>
    </section>
  );
}
