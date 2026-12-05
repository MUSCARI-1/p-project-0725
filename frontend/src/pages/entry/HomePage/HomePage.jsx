import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import HeroCard from "../../../components/home/HeroCard";
import LoginPromoCard from "../../../components/home/LoginPromoCard";
import CategoryGrid from "../../../components/home/CategoryGrid";
import DeadlinePolicies from "../../../components/home/DeadlinePolicies";
import AiQuestionExamples from "../../../components/home/AiQuestionExamples";
import RecentPolicies from "../../../components/home/RecentPolicies";
import {
  SAMPLE_POLICY_COUNT,
  SAMPLE_CATEGORY_COUNTS,
  SAMPLE_DEADLINE_POLICIES,
  SAMPLE_RECENT_POLICIES,
} from "../../../mocks/homeSample.js";
import styles from "./HomePage.module.css";

// 1단계: 화면만. 데이터는 mocks/homeSample.js의 고정값이고, 이동·API 연결은 아직 없다.
export default function HomePage() {
  return (
    <PageLayout activeMenu="home">
      <PageContainer className={styles.page}>
        <div className={styles.top}>
          <HeroCard policyCount={SAMPLE_POLICY_COUNT} />
          <LoginPromoCard />
        </div>
        <CategoryGrid counts={SAMPLE_CATEGORY_COUNTS} />
        <DeadlinePolicies policies={SAMPLE_DEADLINE_POLICIES} />
        <AiQuestionExamples />
        <RecentPolicies policies={SAMPLE_RECENT_POLICIES} />
      </PageContainer>
    </PageLayout>
  );
}
