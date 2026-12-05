import PageLayout from "../../../components/layout/PageLayout";
import HeroSection from "./HeroSection";
import NameMeaningSection from "./NameMeaningSection";
import ProblemSection from "./ProblemSection";
import StepsSection from "./StepsSection";
import FeaturesSection from "./FeaturesSection";
import DataTrustSection from "./DataTrustSection";
import StartBanner from "./StartBanner";
import styles from "./LandingPage.module.css";

// 1단계: 화면만. 버튼·링크는 모양만 있고 이동은 3단계에서 연결한다.
export default function LandingPage() {
  return (
    <PageLayout activeMenu="intro">
      <main className={styles.page}>
        <HeroSection />
        <NameMeaningSection />
        <ProblemSection />
        <StepsSection />
        <FeaturesSection />
        <DataTrustSection />
        <StartBanner />
      </main>
    </PageLayout>
  );
}
