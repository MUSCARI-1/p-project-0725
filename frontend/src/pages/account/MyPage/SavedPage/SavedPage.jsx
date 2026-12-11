import { Link } from "react-router-dom";
import Button from "../../../../components/ui/Button";
import StatePanel from "../../../../components/ui/StatePanel";
import PolicyCard from "../../../../components/policy/PolicyCard";
import SkeletonCard from "../../../../components/policy/SkeletonCard";
import { MYPAGE } from "../../../../utils/labels.js";
import { ROUTES } from "../../../../utils/routes.js";
import useMyPage from "../MyPageLayout/useMyPage.js";
import styles from "./SavedPage.module.css";

const SKELETON_COUNT = 3;

// /mypage/saved - 저장한 정책
// 서버가 준 순서 그대로 보여 준다. 마감된 정책도 목록에 남고, 마감 표시는 PolicyCard(DdayBadge)가 맡는다
export default function SavedPage() {
  const { favorites } = useMyPage();
  const { status, items, total, reload, unsave, removeError } = favorites;

  return (
    <>
      <div className={styles.header}>
        <h2 className={styles.title}>{MYPAGE.saved.title}</h2>
        {status === "success" && (
          <span className={styles.count}>{MYPAGE.saved.count(total)}</span>
        )}
      </div>

      {removeError && (
        <p className={styles.removeError} role="alert">
          {removeError}
        </p>
      )}

      {status === "loading" && (
        <>
          <p className={styles.srOnly} role="status">
            {MYPAGE.state.loading}
          </p>
          <ul className={styles.list} aria-hidden="true">
            {Array.from({ length: SKELETON_COUNT }, (_, index) => (
              <li key={index}>
                <SkeletonCard />
              </li>
            ))}
          </ul>
        </>
      )}

      {status === "error" && (
        <StatePanel
          kind="error"
          title={MYPAGE.state.errorTitle}
          description={MYPAGE.state.errorDescription}
          actions={
            <Button variant="secondary" size="md" onClick={reload}>
              {MYPAGE.state.retry}
            </Button>
          }
        />
      )}

      {status === "success" && items.length === 0 && (
        <StatePanel
          kind="empty"
          title={MYPAGE.saved.emptyTitle}
          description={MYPAGE.saved.emptyDescription}
          actions={
            <Button as={Link} to={ROUTES.find} variant="secondary" size="md">
              {MYPAGE.saved.emptyAction}
            </Button>
          }
        />
      )}

      {status === "success" && items.length > 0 && (
        <ul className={styles.list}>
          {items.map((policy) => (
            <li key={policy.policy_id}>
              <PolicyCard
                policy={policy}
                variant="saved"
                detailHref={ROUTES.policy(policy.policy_id)}
                isSaved
                onToggleSave={unsave}
                headingLevel={3}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
