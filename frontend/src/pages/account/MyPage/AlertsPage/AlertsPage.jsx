import { useState } from "react";
import Toggle from "../../../../components/ui/Toggle";
import { formatDday } from "../../../../utils/format.js";
import { MYPAGE } from "../../../../utils/labels.js";
import MyPageLayout from "../MyPageLayout";
import { SAMPLE_ALERTS, SAMPLE_SAVED, SAMPLE_USER } from "../sampleData.js";
import styles from "./AlertsPage.module.css";

// /mypage/alerts - 마감 알림 신청 (화면 확인용 고정 샘플)
// 알림 발송은 아직 정해지지 않아서 켜고 끄는 모양만 확인한다 (저장하지 않음)
export default function AlertsPage() {
  const [enabled, setEnabled] = useState(() =>
    Object.fromEntries(
      SAMPLE_ALERTS.map((alert) => [alert.policy.policy_id, alert.enabled]),
    ),
  );
  const counts = { saved: SAMPLE_SAVED.length, alerts: SAMPLE_ALERTS.length };

  return (
    <MyPageLayout active="alerts" user={SAMPLE_USER} counts={counts}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h2 className={styles.title}>{MYPAGE.alerts.title}</h2>
          <span className={styles.count}>
            {MYPAGE.alerts.count(SAMPLE_ALERTS.length)}
          </span>
        </div>
        {/* 이동할 화면이 정해지지 않아 버튼으로만 둔다 */}
        <button type="button" className={styles.settings}>
          {MYPAGE.alerts.settingsLink}
        </button>
      </div>

      <p className={styles.notice}>{MYPAGE.alerts.notice}</p>

      <ul className={styles.list}>
        {SAMPLE_ALERTS.map(({ policy, deadline, timings }) => (
          <li key={policy.policy_id} className={styles.card}>
            <div className={styles.info}>
              <h3 className={styles.name}>{policy.name}</h3>
              <p className={styles.deadline}>
                {MYPAGE.alerts.deadline} {deadline} ·{" "}
                <span className={styles.dday}>
                  {formatDday(policy.days_left)}
                </span>
              </p>
            </div>

            <ul
              className={styles.timings}
              aria-label={MYPAGE.alerts.timingGroup(policy.name)}
            >
              {timings.map((days) => (
                <li key={days} className={styles.timing}>
                  {MYPAGE.alerts.timing(days)}
                </li>
              ))}
            </ul>

            <Toggle
              checked={enabled[policy.policy_id]}
              onChange={(next) =>
                setEnabled((prev) => ({ ...prev, [policy.policy_id]: next }))
              }
              aria-label={MYPAGE.alerts.toggleLabel(policy.name)}
              className={styles.toggle}
            />
          </li>
        ))}
      </ul>
    </MyPageLayout>
  );
}
