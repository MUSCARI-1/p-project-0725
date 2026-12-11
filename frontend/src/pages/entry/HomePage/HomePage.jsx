import { useNavigate } from "react-router-dom";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import HeroCard from "../../../components/home/HeroCard";
import LoginPromoCard from "../../../components/home/LoginPromoCard";
import CategoryGrid from "../../../components/home/CategoryGrid";
import DeadlinePolicies from "../../../components/home/DeadlinePolicies";
import AiQuestionExamples from "../../../components/home/AiQuestionExamples";
import RecentPolicies from "../../../components/home/RecentPolicies";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import useAsync from "../../../hooks/useAsync.js";
import { getMeta, searchPolicies } from "../../../api.js";
import { formatDday } from "../../../utils/format.js";
import { HOME } from "../../../utils/labels.js";
import { ROUTES } from "../../../utils/routes.js";
import { goToFind } from "../../../utils/situationHandoff.js";
import styles from "./HomePage.module.css";

const LIST_SIZE = 3;
// "최근 등록된 정책"으로 볼 기간(일). 서버가 아니라 화면이 정한다 (backend/README.md)
const RECENT_DAYS = 30;

// "마감 D-12", 상시·마감은 접두어 없이 "상시", "마감"
function toDdayText(daysLeft) {
  const text = formatDday(daysLeft);
  const isCountdown = daysLeft !== null && daysLeft !== undefined && daysLeft >= 0;
  return isCountdown ? `${HOME.deadline.ddayPrefix}${text}` : text;
}

const toDeadlineItem = (policy) => ({
  id: policy.policy_id,
  name: policy.name,
  org: policy.operating_org,
  category: policy.category,
  support: policy.support,
  dday: toDdayText(policy.days_left),
});

const toRecentItem = (policy) => ({
  id: policy.policy_id,
  name: policy.name,
  category: policy.category,
  period: policy.apply_period
    ? `${HOME.recent.periodPrefix}${policy.apply_period}`
    : "",
});

export default function HomePage() {
  const navigate = useNavigate();
  const { isLoggedIn, isAuthLoading } = useAuth();
  const meta = useAsync(getMeta);
  const deadline = useAsync(() =>
    searchPolicies({ sort: "deadline", size: LIST_SIZE }),
  );
  const recent = useAsync(() =>
    searchPolicies({ sort: "registered", days: RECENT_DAYS, size: LIST_SIZE }),
  );

  const policyCount =
    meta.status === "success"
      ? meta.data.policy_count.toLocaleString("ko-KR")
      : undefined;

  return (
    <PageLayout activeMenu="home">
      <PageContainer className={styles.page}>
        <div className={styles.top}>
          <HeroCard
            policyCount={policyCount}
            onSubmit={(text) => goToFind(navigate, text)}
          />
          {/* 로그인 상태에서는 로그인 권유 카드를 보이지 않는다 */}
          {!isLoggedIn && (
            <LoginPromoCard
              loginTo={ROUTES.login}
              signupTo={ROUTES.signup}
              pending={isAuthLoading}
            />
          )}
        </div>
        <CategoryGrid
          status={meta.status}
          counts={meta.data?.category_counts}
          onRetry={meta.reload}
          getTo={ROUTES.searchByCategory}
        />
        <DeadlinePolicies
          status={deadline.status}
          policies={(deadline.data?.results ?? []).map(toDeadlineItem)}
          onRetry={deadline.reload}
          getPolicyTo={(policy) => ROUTES.policy(policy.id)}
          moreTo={ROUTES.searchByDeadline}
        />
        <AiQuestionExamples chatTo={ROUTES.chat} />
        <RecentPolicies
          status={recent.status}
          policies={(recent.data?.results ?? []).map(toRecentItem)}
          onRetry={recent.reload}
          getPolicyTo={(policy) => ROUTES.policy(policy.id)}
          moreTo={ROUTES.searchByRegistered}
        />
      </PageContainer>
    </PageLayout>
  );
}
