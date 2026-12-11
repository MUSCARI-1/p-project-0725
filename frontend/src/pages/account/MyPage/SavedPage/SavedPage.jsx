import PolicyCard from "../../../../components/policy/PolicyCard";
import { MYPAGE } from "../../../../utils/labels.js";
import MyPageLayout from "../MyPageLayout";
import { SAMPLE_ALERTS, SAMPLE_SAVED, SAMPLE_USER } from "../sampleData.js";
import styles from "./SavedPage.module.css";

// 저장 해제 동작은 다음 단계에서 연결한다
const noop = () => {};

// /mypage/saved - 저장한 정책 (화면 확인용 고정 샘플)
export default function SavedPage() {
  const counts = { saved: SAMPLE_SAVED.length, alerts: SAMPLE_ALERTS.length };

  return (
    <MyPageLayout active="saved" user={SAMPLE_USER} counts={counts}>
      <div className={styles.header}>
        <h2 className={styles.title}>{MYPAGE.saved.title}</h2>
        <span className={styles.count}>
          {MYPAGE.saved.count(SAMPLE_SAVED.length)}
        </span>
      </div>

      <ul className={styles.list}>
        {SAMPLE_SAVED.map((policy) => (
          <li key={policy.policy_id}>
            <PolicyCard
              policy={policy}
              variant="saved"
              isSaved
              onToggleSave={noop}
              detailHref={`/policies/${policy.policy_id}`}
              headingLevel={3}
            />
          </li>
        ))}
      </ul>
    </MyPageLayout>
  );
}
