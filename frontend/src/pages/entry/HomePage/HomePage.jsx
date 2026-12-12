import { useNavigate } from "react-router-dom";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import HeroCard from "../../../components/home/HeroCard";
import LoginPromoCard from "../../../components/home/LoginPromoCard";
import MemberCard from "../../../components/home/MemberCard";
import CategoryGrid from "../../../components/home/CategoryGrid";
import DeadlinePolicies from "../../../components/home/DeadlinePolicies";
import TodayPicks from "../../../components/home/TodayPicks";
import AiQuestionExamples from "../../../components/home/AiQuestionExamples";
import RecentPolicies from "../../../components/home/RecentPolicies";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import useAsync from "../../../hooks/useAsync.js";
import useFavoriteSummary from "../../../hooks/useFavoriteSummary.js";
import useToday from "../../../hooks/useToday.js";
import { getMeta, searchPolicies } from "../../../api.js";
import { formatDday, toCountText } from "../../../utils/format.js";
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
  const { user, token, isLoggedIn, isAuthLoading, logout } = useAuth();
  // 로그인 상태의 카드 타일 건수 (불러오는 중이거나 실패하면 null → 건수만 숨김)
  const favoriteSummary = useFavoriteSummary(isLoggedIn ? token : null);
  const meta = useAsync(getMeta);
  const deadline = useAsync(() =>
    searchPolicies({ sort: "deadline", size: LIST_SIZE }),
  );
  const recent = useAsync(() =>
    searchPolicies({ sort: "registered", days: RECENT_DAYS, size: LIST_SIZE }),
  );

  // 로그인한 홈(저장된 로그인 정보를 확인하는 중 포함)은 마감 임박 정책 자리에 오늘의 추천을 둔다.
  // 확인 중에도 로그인 홈 모양이라 비로그인 섹션이 잠깐 보였다 바뀌지 않는다
  const isMemberHome = isLoggedIn || isAuthLoading;
  // 비로그인이면 부르지 않는다. 로그인·로그아웃·계정 변경은 token으로 따라간다
  const today = useToday(isMemberHome ? token : null);

  // 로그인한 홈은 "최근 등록된 정책" 자리에 "나에게 맞는 새 정책"을 둔다.
  // 내 조건을 알 수 없거나(생년월일 없음) 불러오지 못하면 모두에게 같은 최근 등록 목록을 그대로 보여 준다
  const showNewForMe =
    isMemberHome &&
    (today.status === "loading" ||
      (today.status === "success" && today.data.status === "ok"));
  const newForMe =
    today.status === "success" ? today.data?.new_for_me : undefined;

  // 로그아웃하면 서비스 홈으로 간다 (이미 홈이라 로그인 안내 카드로 바뀐다)
  const handleLogout = () => {
    logout();
    navigate(ROUTES.home);
  };

  // 값이 없거나 숫자가 아니면 숫자 없이 보인다
  const policyCount =
    meta.status === "success" ? toCountText(meta.data?.policy_count) : undefined;

  return (
    <PageLayout activeMenu="home">
      <PageContainer className={styles.page}>
        <div className={styles.top}>
          <HeroCard
            policyCount={policyCount}
            onSubmit={(text) => goToFind(navigate, text)}
          />
          {/* 로그인 상태는 계정 카드, 아니면 로그인 안내 카드. 확인 중에는 안내 카드의 자리만 잡는다 */}
          {isLoggedIn ? (
            <MemberCard
              nickname={user?.nickname}
              savedCount={favoriteSummary?.saved}
              deadlineCount={favoriteSummary?.deadline}
              onLogout={handleLogout}
            />
          ) : (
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
        {isMemberHome ? (
          <TodayPicks
            status={today.status}
            data={today.data}
            onRetry={today.reload}
          />
        ) : (
          <DeadlinePolicies
            status={deadline.status}
            policies={(deadline.data?.results ?? []).map(toDeadlineItem)}
            onRetry={deadline.reload}
            getPolicyTo={(policy) => ROUTES.policy(policy.id)}
            moreTo={ROUTES.searchByDeadline}
          />
        )}
        <AiQuestionExamples chatTo={ROUTES.chat} />
        {showNewForMe ? (
          <RecentPolicies
            title={HOME.newForMe.title}
            status={today.status}
            policies={(newForMe?.results ?? []).map(toRecentItem)}
            aside={
              newForMe && HOME.newForMe.summary(newForMe.days, newForMe.total)
            }
            emptyText={newForMe && HOME.newForMe.empty(newForMe.days)}
            getPolicyTo={(policy) => ROUTES.policy(policy.id)}
          />
        ) : (
          <RecentPolicies
            status={recent.status}
            policies={(recent.data?.results ?? []).map(toRecentItem)}
            onRetry={recent.reload}
            getPolicyTo={(policy) => ROUTES.policy(policy.id)}
            moreTo={ROUTES.searchByRegistered}
          />
        )}
      </PageContainer>
    </PageLayout>
  );
}
