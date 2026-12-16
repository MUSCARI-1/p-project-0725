import { AlarmClock, Check } from "lucide-react";
import { Link } from "react-router-dom";
import PageContainer from "../../../../components/layout/PageContainer";
import Button from "../../../../components/ui/Button";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { LANDING } from "../../../../utils/labels.js";
import { ROUTES } from "../../../../utils/routes.js";
import ConditionChips from "../../../../components/policy/ConditionChips";
import DdayBadge from "../../../../components/policy/DdayBadge";
import EligibilityBadge from "../../../../components/policy/EligibilityBadge";
import ReasonItem from "../../../../components/policy/ReasonItem";
import styles from "./HeroSection.module.css";

// 첫 화면
// onShowSteps: "어떻게 찾아 주나요?"를 눌렀을 때 (같은 페이지의 「04 이용 방법」으로 이동)
export default function HeroSection({ onShowSteps }) {
  const { hero, preview } = LANDING;
  const { isLoggedIn, isAuthLoading } = useAuth();

  return (
    <section className={styles.root}>
      <PageContainer as="div" className={styles.inner}>
        {/* 장식 (스크린 리더는 건너뜀) */}
        <span className={`${styles.circle} ${styles.circleLarge}`} aria-hidden="true" />
        <span className={`${styles.circle} ${styles.circleSmall}`} aria-hidden="true" />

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
            <Button as={Link} to={ROUTES.chat} size="lg" className={styles.button}>
              {hero.primary}
            </Button>
            <Button
              variant="secondary"
              size="lg"
              className={styles.button}
              onClick={onShowSteps}
            >
              {hero.secondary}
            </Button>
          </div>
          {/* 로그인 안내는 로그인 상태에서 숨긴다. 확인 중에는 자리만 잡아 깜빡이지 않게 한다 */}
          {!isLoggedIn && (
            <p
              className={`${styles.note} ${isAuthLoading ? styles.pending : ""}`}
              aria-hidden={isAuthLoading || undefined}
            >
              {hero.note}
            </p>
          )}
        </div>

        <div className={styles.previewWrap}>
          <div className={styles.preview}>
            <p className={styles.label}>{preview.situationLabel}</p>
            <p className={styles.situation}>{preview.situation}</p>
            <p className={`${styles.label} ${styles.labelSpaced}`}>
              {preview.conditionLabel}
            </p>
            {/* 칩 위에 제목이 이미 있어서 ConditionChips의 제목은 뺀다 */}
            <ConditionChips
              label={null}
              items={preview.conditions}
              className={styles.chips}
            />

            <div className={styles.result}>
              <div className={styles.resultHead}>
                <EligibilityBadge value="eligible" />
                <DdayBadge daysLeft={preview.daysLeft} />
              </div>
              <h2 className={styles.policyName}>{preview.policyName}</h2>
              <ul className={styles.reasons}>
                {preview.reasons.map((reason) => (
                  <ReasonItem key={reason} result="met" text={reason} />
                ))}
              </ul>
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
