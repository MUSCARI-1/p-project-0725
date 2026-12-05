import PageLayout from "../../../components/layout/PageLayout";
import HeroSection from "./HeroSection";
import NameMeaningSection from "./NameMeaningSection";
import ProblemSection from "./ProblemSection";
import StepsSection from "./StepsSection";
import FeaturesSection from "./FeaturesSection";
import DataTrustSection from "./DataTrustSection";
import StartBanner from "./StartBanner";
import useAsync from "../../../hooks/useAsync.js";
import { getMeta } from "../../../api.js";
import { LANDING } from "../../../utils/labels.js";
import { formatCount, roundPolicyCount } from "../../../utils/metaFormat.js";
import styles from "./LandingPage.module.css";

// 정책 수만 /api/meta에서 받아 온다. 소개 화면이라 로딩·오류 화면은 두지 않고,
// 받기 전이나 실패했을 때는 기본값(LANDING.policyCountDefault)을 그대로 보여 준다.
// 버튼·링크는 모양만 있고 이동은 3단계에서 연결한다.
export default function LandingPage() {
  const meta = useAsync(getMeta);
  const policyCount = meta.status === "success" ? meta.data.policy_count : null;

  const policyCountText = LANDING.approxCount(
    formatCount(roundPolicyCount(policyCount) ?? LANDING.policyCountDefault),
  );

  return (
    <PageLayout activeMenu="intro">
      <main className={styles.page}>
        <HeroSection />
        <NameMeaningSection />
        <ProblemSection policyCountText={policyCountText} />
        <StepsSection />
        <FeaturesSection />
        <DataTrustSection policyCountText={policyCountText} />
        <StartBanner />
      </main>
    </PageLayout>
  );
}
