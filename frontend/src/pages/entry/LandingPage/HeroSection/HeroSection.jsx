import { AlarmClock, Check } from "lucide-react";
import PageContainer from "../../../../components/layout/PageContainer";
import Button from "../../../../components/ui/Button";
import { LANDING } from "../../../../utils/labels.js";
import LandingEligibilityBadge from "../LandingEligibilityBadge";
import LandingConditionChips from "../LandingConditionChips";
import LandingReasonItem from "../LandingReasonItem";
import LandingDdayBadge from "../LandingDdayBadge";
import styles from "./HeroSection.module.css";

// 첫 화면. 버튼은 모양만 있고 이동은 3단계에서 붙인다.
export default function HeroSection() {
  const { hero, preview } = LANDING;

  return (
    <section className={styles.root}>
      <PageContainer as="div" className={styles.inner}>
        {/* 장식 (스크린 리더는 건너뜀) */}
        <span className={`${styles.circle} ${styles.circleLarge}`} aria-hidden="true" />
        <span className={`${styles.circle} ${styles.circleSmall}`} aria-hidden="true" />
        <span className={`${styles.dot} ${styles.dotA}`} aria-hidden="true" />
        <span className={`${styles.dot} ${styles.dotB}`} aria-hidden="true" />
        <span className={`${styles.dot} ${styles.dotC}`} aria-hidden="true" />

        <div className={styles.intro}>
          <p className={styles.badge}>{hero.badge}</p>
          <h1 className={styles.title}>
            {hero.titleLines.map((line) => (
              <span key={line[0].text} className={styles.titleLine}>
                {line.map((part) => (
                  <span
                    key={part.text}
                    className={part.accent ? styles.accent : undefined}
                  >
                    {part.text}
                  </span>
                ))}{" "}
              </span>
            ))}
          </h1>
          <p className={styles.description}>
            {hero.descriptionLines.map((line) => (
              <span key={line} className={styles.descriptionLine}>
                {line}{" "}
              </span>
            ))}
          </p>
          <div className={styles.buttons}>
            <Button size="lg" className={styles.button}>
              {hero.primary}
            </Button>
            <Button variant="secondary" size="lg" className={styles.button}>
              {hero.secondary}
            </Button>
          </div>
          <p className={styles.note}>{hero.note}</p>
        </div>

        <div className={styles.previewWrap}>
          <div className={styles.preview}>
            <p className={styles.label}>{preview.situationLabel}</p>
            <p className={styles.situation}>{preview.situation}</p>
            <p className={`${styles.label} ${styles.labelSpaced}`}>
              {preview.conditionLabel}
            </p>
            <LandingConditionChips items={preview.conditions} />

            <div className={styles.result}>
              <div className={styles.resultHead}>
                <LandingEligibilityBadge status="eligible" />
                <LandingDdayBadge text={preview.dday} />
              </div>
              <h2 className={styles.policyName}>{preview.policyName}</h2>
              <div className={styles.reasons}>
                {preview.reasons.map((reason) => (
                  <LandingReasonItem key={reason}>{reason}</LandingReasonItem>
                ))}
              </div>
              <p className={styles.evidence}>{preview.evidence}</p>
            </div>
          </div>

          {/* 떠 있는 작은 배지 (장식) */}
          <p className={`${styles.floating} ${styles.floatEvidence}`}>
            <span className={styles.floatMark} aria-hidden="true">
              <Check size={12} strokeWidth={3} />
            </span>
            {preview.floatEvidence}
          </p>
          <p className={`${styles.floating} ${styles.floatAlarm}`}>
            <AlarmClock size={20} aria-hidden="true" className={styles.floatIcon} />
            {preview.floatAlarm}
          </p>
        </div>
      </PageContainer>
    </section>
  );
}
