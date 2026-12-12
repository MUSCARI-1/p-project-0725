import { Link } from "react-router-dom";
import Button from "../../ui/Button";
import SectionHeader from "../../ui/SectionHeader";
import StatePanel from "../../ui/StatePanel";
import PolicyCard from "../../policy/PolicyCard";
import SkeletonCard from "../../policy/SkeletonCard";
import { HOME } from "../../../utils/labels.js";
import { ROUTES } from "../../../utils/routes.js";
import styles from "./TodayPicks.module.css";

// 백엔드는 최대 5개를 주지만 홈에는 앞 3개만 보여 준다
const PICK_COUNT = 3;

// 로그인 후 홈의 "오늘의 추천 정책" (피그마 「01-1」, 상태는 「01-2」)
// status: "loading" | "error" | "success" / data: GET /api/me/today 응답
export default function TodayPicks({ status, data, onRetry }) {
  const { today } = HOME;
  const isProfileNeeded =
    status === "success" && data.status === "profile_needed";
  const picks =
    status === "success" ? data.picks.slice(0, PICK_COUNT) : [];
  // 추천 기준은 최근 관심 단어로 골랐을 때만 보여 준다. "내 조건 기준"(type: profile)은 숨긴다
  const basisText =
    status === "success" && data.basis?.type === "keywords"
      ? data.basis.text
      : undefined;

  const aside =
    status === "loading" ? (
      <span className={styles.loading} role="status">
        <span className={styles.spinner} aria-hidden="true" />
        {today.loading}
      </span>
    ) : (
      basisText
    );

  const renderBody = () => {
    if (status === "loading") {
      return (
        <div className={styles.list} aria-busy="true">
          {Array.from({ length: PICK_COUNT }, (_, index) => (
            <SkeletonCard key={index} className={styles.skeleton} />
          ))}
        </div>
      );
    }

    if (status === "error") {
      return (
        <StatePanel
          kind="error"
          title={today.error.title}
          description={today.error.description}
          actions={
            <Button variant="secondary" size="md" onClick={onRetry}>
              {HOME.state.retry}
            </Button>
          }
        />
      );
    }

    // 생년월일이 없으면 큰 패널 대신 한 줄로만 안내한다
    if (isProfileNeeded) {
      return (
        <p className={styles.notice}>
          {today.profileNeeded.description}
          <Link to={ROUTES.mypageProfile} className={styles.noticeLink}>
            {today.profileNeeded.link}
          </Link>
        </p>
      );
    }

    if (picks.length === 0) {
      return (
        <StatePanel
          kind="empty"
          title={today.empty.title}
          description={today.empty.description}
          actions={
            <>
              <Button as={Link} to={ROUTES.find} size="md">
                {today.empty.primary}
              </Button>
              <Button as={Link} to={ROUTES.chat} variant="secondary" size="md">
                {today.empty.secondary}
              </Button>
            </>
          }
        />
      );
    }

    return (
      <ul className={styles.list}>
        {picks.map((policy) => (
          <li key={policy.policy_id}>
            <PolicyCard
              policy={policy}
              variant="result"
              maxReasons={1}
              detailHref={ROUTES.policy(policy.policy_id)}
              className={styles.card}
            />
          </li>
        ))}
      </ul>
    );
  };

  return (
    <section className={styles.root}>
      <SectionHeader title={today.title} aside={aside} />
      {renderBody()}
    </section>
  );
}
