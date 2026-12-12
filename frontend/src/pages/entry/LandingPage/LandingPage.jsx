import { useRef } from "react";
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
import { formatCount, roundPolicyCount } from "../../../utils/format.js";
import styles from "./LandingPage.module.css";

// 정책 수만 /api/meta에서 받아 온다. 소개 화면이라 로딩·오류 화면은 두지 않고,
// 받기 전이나 실패했을 때는 기본값(LANDING.policyCountDefault)을 그대로 보여 준다.
export default function LandingPage() {
  const stepsTitleRef = useRef(null);
  const meta = useAsync(getMeta);
  const policyCount = meta.status === "success" ? meta.data?.policy_count : null;

  const policyCountText = LANDING.approxCount(
    formatCount(roundPolicyCount(policyCount) ?? LANDING.policyCountDefault),
  );

  // "어떻게 찾아 주나요?": 「04 이용 방법」 제목으로 스크롤하고 키보드 포커스도 옮김
  // (Tab을 누르면 그 섹션부터 이어진다). '동작 줄이기'를 켠 사용자는 애니메이션 없이 바로 이동
  const showSteps = () => {
    const title = stepsTitleRef.current;
    if (!title) return;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    title.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
    title.focus({ preventScroll: true });
  };

  return (
    <PageLayout activeMenu="intro">
      <main className={styles.page}>
        <HeroSection onShowSteps={showSteps} />
        <NameMeaningSection />
        <ProblemSection policyCountText={policyCountText} />
        <StepsSection titleRef={stepsTitleRef} />
        <FeaturesSection />
        <DataTrustSection policyCountText={policyCountText} />
        <StartBanner />
      </main>
    </PageLayout>
  );
}
