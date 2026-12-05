import { useEffect, useState } from "react";
import PageLayout from "../../../components/layout/PageLayout";
import HeroSection from "./HeroSection";
import NameMeaningSection from "./NameMeaningSection";
import ProblemSection from "./ProblemSection";
import StepsSection from "./StepsSection";
import FeaturesSection from "./FeaturesSection";
import DataTrustSection from "./DataTrustSection";
import StartBanner from "./StartBanner";
import { getMeta } from "../../../api.js";
import { LANDING } from "../../../utils/labels.js";
import { formatCount, roundPolicyCount } from "../../../utils/metaFormat.js";
import styles from "./LandingPage.module.css";

// 정책 수만 /api/meta에서 받아 온다. 소개 화면이라 로딩·오류 화면은 두지 않고,
// 받기 전이나 실패했을 때는 기본값(LANDING.policyCountDefault)을 그대로 보여 준다.
// 버튼·링크는 모양만 있고 이동은 3단계에서 연결한다.
export default function LandingPage() {
  const [policyCount, setPolicyCount] = useState(null);

  useEffect(() => {
    let isCancelled = false;
    getMeta()
      .then((meta) => {
        if (!isCancelled) setPolicyCount(meta.policy_count);
      })
      .catch((error) => {
        // 사용자에게는 아무것도 보이지 않게 하고 콘솔에만 남김
        console.error("정책 수를 불러오지 못했어요", error);
      });
    return () => {
      isCancelled = true;
    };
  }, []);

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
