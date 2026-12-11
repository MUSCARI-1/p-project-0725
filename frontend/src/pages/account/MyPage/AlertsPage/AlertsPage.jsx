import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../../../components/ui/Button";
import StatePanel from "../../../../components/ui/StatePanel";
import Toggle from "../../../../components/ui/Toggle";
import { getDeadlineDate } from "../../../../utils/deadline.js";
import { formatDday } from "../../../../utils/format.js";
import { MYPAGE } from "../../../../utils/labels.js";
import { toMyPageMessage } from "../../../../utils/mypageErrors.js";
import { ROUTES } from "../../../../utils/routes.js";
import { isUpcoming } from "../MyPageLayout/useMyPageData.js";
import useMyPage from "../MyPageLayout/useMyPage.js";
import styles from "./AlertsPage.module.css";

// 마감 며칠 전에 알릴지 고를 수 있는 값
const TIMING_OPTIONS = [7, 3, 1];

// /mypage/alerts - 마감 알림 신청
// 저장한 정책 중 마감이 남은 정책을 마감이 가까운 순으로 보여 준다.
// 알림 설정은 백엔드 API가 없어 목업(api.js)에 담기만 하고, 알림은 발송되지 않는다.
export default function AlertsPage() {
  const { favorites, alerts } = useMyPage();
  const [notice, setNotice] = useState("");
  const [saveError, setSaveError] = useState("");

  const upcoming = favorites.items
    .filter(isUpcoming)
    .sort((a, b) => a.days_left - b.days_left);
  const status = alerts.status === "error" ? "error" : favorites.status;

  const update = async (policy, change) => {
    const current = alerts.settings.policies[policy.policy_id] ?? {
      enabled: false,
      timings: [],
    };
    const next = { ...current, ...change };
    setSaveError("");
    try {
      await alerts.save({
        ...alerts.settings,
        policies: { ...alerts.settings.policies, [policy.policy_id]: next },
      });
      setNotice(MYPAGE.alerts.comingSoon);
    } catch (error) {
      setSaveError(toMyPageMessage(error));
    }
  };

  // 켤 때 고른 시점이 하나도 없으면 가능한 시점을 모두 고른 것으로 시작한다
  const toggle = (policy, enabled) => {
    const current = alerts.settings.policies[policy.policy_id];
    const timings =
      enabled && !current?.timings?.length
        ? TIMING_OPTIONS.filter((days) => days <= policy.days_left)
        : (current?.timings ?? []);
    return update(policy, { enabled, timings });
  };

  const toggleTiming = (policy, days) => {
    const current = alerts.settings.policies[policy.policy_id];
    const has = current?.timings?.includes(days);
    const timings = has
      ? current.timings.filter((value) => value !== days)
      : [...(current?.timings ?? []), days].sort((a, b) => b - a);
    return update(policy, { timings });
  };

  return (
    <>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h2 className={styles.title}>{MYPAGE.alerts.title}</h2>
          {status === "success" && alerts.count !== null && (
            <span className={styles.count}>
              {MYPAGE.alerts.count(alerts.count)}
            </span>
          )}
        </div>
        {/* 이동할 화면이 아직 없어서 누르면 준비 중 안내만 보여 준다 */}
        <button
          type="button"
          className={styles.settings}
          onClick={() => setNotice(MYPAGE.alerts.comingSoon)}
        >
          {MYPAGE.alerts.settingsLink}
        </button>
      </div>

      <p className={styles.notice}>{MYPAGE.alerts.notice}</p>
      <p className={styles.comingSoon} role="status">
        {notice}
      </p>
      {saveError && (
        <p className={styles.saveError} role="alert">
          {saveError}
        </p>
      )}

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
          title={MYPAGE.alerts.emptyTitle}
          description={MYPAGE.alerts.emptyDescription}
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
            const setting = alerts.settings.policies[policy.policy_id];
            const enabled = Boolean(setting?.enabled);
            const deadline = getDeadlineDate(policy.apply_period);
            return (
              <li key={policy.policy_id} className={styles.card}>
                <div className={styles.info}>
                  <h3 className={styles.name}>{policy.name}</h3>
                  <p className={styles.deadline}>
                    {deadline && `${MYPAGE.alerts.deadline} ${deadline} · `}
                    <span className={styles.dday}>
                      {formatDday(policy.days_left)}
                    </span>
                  </p>
                </div>

                <div
                  className={styles.timings}
                  role="group"
                  aria-label={MYPAGE.alerts.timingGroup(policy.name)}
                >
                  {TIMING_OPTIONS.filter(
                    (days) => days <= policy.days_left,
                  ).map((days) => (
                    <button
                      key={days}
                      type="button"
                      className={styles.timing}
                      aria-pressed={Boolean(setting?.timings?.includes(days))}
                      disabled={!enabled}
                      onClick={() => toggleTiming(policy, days)}
                    >
                      {MYPAGE.alerts.timing(days)}
                    </button>
                  ))}
                </div>

                <Toggle
                  checked={enabled}
                  onChange={(next) => toggle(policy, next)}
                  aria-label={MYPAGE.alerts.toggleLabel(policy.name)}
                  className={styles.toggle}
                />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
