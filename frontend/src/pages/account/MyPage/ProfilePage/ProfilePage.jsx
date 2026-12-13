import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { updateMe } from "../../../../api.js";
import Button from "../../../../components/ui/Button";
import StatePanel from "../../../../components/ui/StatePanel";
import TextField from "../../../../components/ui/TextField";
import ConditionChips from "../../../../components/policy/ConditionChips";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import useSessionExpired from "../../../../hooks/useSessionExpired.js";
import {
  parseBirthInput,
  toDisplayBirth,
} from "../../../../utils/birthDate.js";
import { MYPAGE } from "../../../../utils/labels.js";
import { toMyPageMessage } from "../../../../utils/mypageErrors.js";
import { buildProfileChips } from "../../../../utils/profileChips.js";
import { ROUTES } from "../../../../utils/routes.js";
import useMyPage from "../MyPageLayout/useMyPage.js";
import WithdrawModal from "./WithdrawModal";
import styles from "./ProfilePage.module.css";

const { profile: text } = MYPAGE;

// "저장했어요" 안내가 보이는 시간
const SAVED_MESSAGE_MS = 3000;

// /mypage/profile - 내 정보 수정
// 지금 서버에 저장할 수 있는 건 생년월일뿐이다 (PATCH /api/me는 닉네임을 받지 않는다).
// 지역·소득 등은 칩으로 보여 주기만 하고 "조건 수정"에서 고친다.
// ai_keywords는 AI가 뽑은 값이라 화면에 보여 주지도, 고치게 하지도 않는다.
export default function ProfilePage() {
  const { me, setMe } = useMyPage();
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);

  return (
    <>
      <h2 className={styles.title}>{text.title}</h2>

      {me.status === "loading" && (
        <p className={styles.loading} role="status" aria-busy="true">
          {MYPAGE.state.loading}
        </p>
      )}

      {me.status === "error" && (
        <StatePanel
          kind="error"
          title={MYPAGE.state.errorTitle}
          description={MYPAGE.state.errorDescription}
          actions={
            <Button variant="secondary" size="md" onClick={me.reload}>
              {MYPAGE.state.retry}
            </Button>
          }
        />
      )}

      {me.status === "success" && <ProfileForm me={me.data} onSaved={setMe} />}

      {me.status === "success" && (
        <div className={styles.withdrawRow}>
          <button
            type="button"
            className={styles.withdraw}
            onClick={() => setIsWithdrawOpen(true)}
          >
            {text.withdraw}
          </button>
        </div>
      )}

      <WithdrawModal
        isOpen={isWithdrawOpen}
        onClose={() => setIsWithdrawOpen(false)}
      />
    </>
  );
}

function ProfileForm({ me, onSaved }) {
  const { token } = useAuth();
  const handleExpired = useSessionExpired();
  const birthId = useId();
  const [birth, setBirth] = useState(() =>
    toDisplayBirth(me.profile.birth_date),
  );
  const [birthError, setBirthError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const chips = buildProfileChips(me.profile);

  // 저장한 값과 같으면 저장 버튼을 쓸 수 없다. 잘못 입력한 값은 "바뀐 것"으로 보고,
  // 눌렀을 때 입력 오류를 알려 준다
  const parsedBirth = parseBirthInput(birth);
  const isUnchanged =
    !parsedBirth.error && parsedBirth.value === me.profile.birth_date;

  // "저장했어요"는 몇 초 뒤 사라진다
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(""), SAVED_MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [message]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSaving) return;
    setSubmitError("");
    setMessage("");

    const parsed = parsedBirth;
    if (parsed.error) {
      setBirthError(text.birth.errors[parsed.error]);
      return;
    }
    setBirthError("");

    // 바뀐 항목만 보낸다
    const changes = {};
    if (parsed.value !== me.profile.birth_date)
      changes.birth_date = parsed.value;
    if (Object.keys(changes).length === 0) return;

    setIsSaving(true);
    try {
      const updated = await updateMe(token, changes);
      onSaved(updated);
      setBirth(toDisplayBirth(updated.profile.birth_date));
      setMessage(text.birth.saved);
    } catch (error) {
      if (handleExpired(error)) return;
      // 실패해도 입력한 값은 그대로 둔다
      setSubmitError(toMyPageMessage(error, "saveFailed"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className={styles.card} onSubmit={handleSubmit} noValidate>
      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>{text.account}</h3>
        <TextField
          label={text.email.label}
          value={me.email}
          helper={text.email.helper}
          type="email"
          autoComplete="email"
          disabled
          readOnly
        />
        <TextField
          label={text.nickname.label}
          value={me.nickname}
          placeholder={text.nickname.placeholder}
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
          <Link
            to={ROUTES.find}
            state={{ editProfile: true }}
            className={styles.editLink}
          >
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
              onChange={(event) => {
                setBirth(event.target.value);
                setBirthError("");
                setMessage("");
              }}
              placeholder={text.birth.placeholder}
              helper={text.birth.helper}
              error={birthError}
              inputMode="numeric"
              autoComplete="bday"
              className={styles.birthField}
            />
            <Button
              type="submit"
              variant="secondary"
              size="lg"
              className={styles.save}
              isLoading={isSaving}
              disabled={isUnchanged}
            >
              {text.birth.save}
            </Button>
          </div>
          <p className={styles.saveMessage} role="status">
            {message}
          </p>
          {submitError && (
            <p className={styles.saveError} role="alert">
              {submitError}
            </p>
          )}
        </div>

        {chips.length > 0 ? (
          <ConditionChips label="" items={chips} className={styles.chips} />
        ) : (
          <p className={styles.empty}>{text.conditions.empty}</p>
        )}
      </section>
    </form>
  );
}
