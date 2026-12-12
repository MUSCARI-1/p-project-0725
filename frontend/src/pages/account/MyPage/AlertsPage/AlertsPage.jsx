import { Link } from "react-router-dom";
import Button from "../../../../components/ui/Button";
import StatePanel from "../../../../components/ui/StatePanel";
import DdayBadge from "../../../../components/policy/DdayBadge";
import {
  DEADLINE_SOON_DAYS,
  getDeadlineDate,
  isDeadlineSoon,
} from "../../../../utils/deadline.js";
import { MYPAGE } from "../../../../utils/labels.js";
import { ROUTES } from "../../../../utils/routes.js";
import useMyPage from "../MyPageLayout/useMyPage.js";
import styles from "./AlertsPage.module.css";

// /mypage/alerts - 마감 임박
// 저장한 정책 중 마감이 남은 정책을 마감이 가까운 순으로 보여 준다.
// 알림은 보내지 않고, 서버가 준 days_left로 남은 일수만 보여 준다 (백엔드 결정).
// 주소는 /mypage/alerts 그대로 둔다 (App.jsx 경로를 바꾸지 않기 위해)
export default function AlertsPage() {
  const { favorites } = useMyPage();
  const { status } = favorites;

  const upcoming = favorites.items
    .filter(isDeadlineSoon)
    .sort((a, b) => a.days_left - b.days_left);

  return (
    <>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h2 className={styles.title}>{MYPAGE.deadline.title}</h2>
          {status === "success" && (
            <span className={styles.count}>
              {MYPAGE.deadline.count(upcoming.length)}
            </span>
          )}
        </div>
      </div>

      <p className={styles.notice}>
        {MYPAGE.deadline.notice(DEADLINE_SOON_DAYS)}
      </p>

      {status === "loading" && (
        <p className={styles.loading} role="status" aria-busy="true">
          {MYPAGE.state.loading}
        </p>
      )}

      {status === "error" && (
        <StatePanel
          kind="error"
          title={MYPAGE.state.errorTitle}
          description={MYPAGE.state.errorDescription}
          actions={
            <Button variant="secondary" size="md" onClick={favorites.reload}>
              {MYPAGE.state.retry}
            </Button>
          }
        />
      )}

      {status === "success" && upcoming.length === 0 && (
        <StatePanel
          kind="empty"
          title={MYPAGE.deadline.emptyTitle(DEADLINE_SOON_DAYS)}
          description={MYPAGE.deadline.emptyDescription}
          actions={
            <Button
              as={Link}
              to={ROUTES.mypageSaved}
              variant="secondary"
              size="md"
            >
              {MYPAGE.menu.saved}
            </Button>
          }
        />
      )}

      {status === "success" && upcoming.length > 0 && (
        <ul className={styles.list}>
          {upcoming.map((policy) => {
            const deadline = getDeadlineDate(policy.apply_period);
            return (
              <li key={policy.policy_id} className={styles.card}>
                <div className={styles.info}>
                  <h3 className={styles.name}>
                    <Link
                      to={ROUTES.policy(policy.policy_id)}
                      className={styles.nameLink}
                    >
                      {policy.name}
                    </Link>
                  </h3>
                  {deadline && (
                    <p className={styles.deadline}>
                      {MYPAGE.deadline.deadlineDate} {deadline}
                    </p>
                  )}
                </div>
                <DdayBadge daysLeft={policy.days_left} />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
