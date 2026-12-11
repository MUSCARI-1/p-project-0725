import { useId, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../../../components/ui/Button";
import Modal from "../../../../components/ui/Modal";
import TextField from "../../../../components/ui/TextField";
import ConditionChips from "../../../../components/policy/ConditionChips";
import { MYPAGE } from "../../../../utils/labels.js";
import { buildProfileChips } from "../../../../utils/profileChips.js";
import { ROUTES } from "../../../../utils/routes.js";
import MyPageLayout from "../MyPageLayout";
import { SAMPLE_ALERTS, SAMPLE_SAVED, SAMPLE_USER } from "../sampleData.js";
import styles from "./ProfilePage.module.css";

const { profile: text, withdraw: withdrawText } = MYPAGE;

// 샘플의 "1999-05-12"를 화면에 보이는 "1999. 05. 12"로
const toDisplayDate = (value) => value.replaceAll("-", ". ");

// /mypage/profile - 내 정보 수정 (화면 확인용 고정 샘플)
// 저장·탈퇴 버튼의 동작은 다음 단계에서 연결한다
export default function ProfilePage() {
  const birthId = useId();
  const [birth, setBirth] = useState(
    toDisplayDate(SAMPLE_USER.profile.birth_date),
  );
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const counts = { saved: SAMPLE_SAVED.length, alerts: SAMPLE_ALERTS.length };
  const chips = buildProfileChips(SAMPLE_USER.profile);

  return (
    <MyPageLayout active="profile" user={SAMPLE_USER} counts={counts}>
      <h2 className={styles.title}>{text.title}</h2>

      <form
        className={styles.card}
        onSubmit={(event) => event.preventDefault()}
        noValidate
      >
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>{text.account}</h3>
          <TextField
            label={text.email.label}
            value={SAMPLE_USER.email}
            helper={text.email.helper}
            type="email"
            autoComplete="email"
            disabled
            readOnly
          />
          <TextField
            label={text.nickname.label}
            value={SAMPLE_USER.nickname}
            helper={text.nickname.helper}
            autoComplete="nickname"
            disabled
            readOnly
          />
        </section>

        <hr className={styles.divider} />

        <section className={styles.section}>
          <div className={styles.conditionHeader}>
            <h3 className={styles.sectionTitle}>{text.conditions.title}</h3>
            <Link to={ROUTES.find} className={styles.editLink}>
              {text.conditions.editLink}
            </Link>
          </div>
          <p className={styles.description}>{text.conditions.description}</p>

          <div className={styles.birth}>
            <label htmlFor={birthId} className={styles.birthLabel}>
              {text.birth.label}
            </label>
            <div className={styles.birthRow}>
              <TextField
                id={birthId}
                label={text.birth.label}
                hideLabel
                value={birth}
                onChange={(event) => setBirth(event.target.value)}
                placeholder={text.birth.placeholder}
                helper={text.birth.helper}
                inputMode="numeric"
                autoComplete="bday"
                className={styles.birthField}
              />
              <Button
                type="submit"
                variant="secondary"
                size="lg"
                className={styles.save}
              >
                {text.birth.save}
              </Button>
            </div>
          </div>

          {chips.length > 0 ? (
            <ConditionChips label="" items={chips} className={styles.chips} />
          ) : (
            <p className={styles.empty}>{text.conditions.empty}</p>
          )}
        </section>
      </form>

      <div className={styles.withdrawRow}>
        <button
          type="button"
          className={styles.withdraw}
          onClick={() => setIsWithdrawOpen(true)}
        >
          {text.withdraw}
        </button>
      </div>

      <Modal
        isOpen={isWithdrawOpen}
        onClose={() => setIsWithdrawOpen(false)}
        title={withdrawText.title}
      >
        <p className={styles.modalDescription}>{withdrawText.description}</p>
        <TextField
          label={withdrawText.password.label}
          hideLabel
          type="password"
          placeholder={withdrawText.password.placeholder}
          autoComplete="current-password"
        />
        <div className={styles.modalActions}>
          <Button size="lg" onClick={() => setIsWithdrawOpen(false)}>
            {withdrawText.cancel}
          </Button>
          <Button variant="secondary" size="lg">
            {withdrawText.confirm}
          </Button>
        </div>
      </Modal>
    </MyPageLayout>
  );
}
