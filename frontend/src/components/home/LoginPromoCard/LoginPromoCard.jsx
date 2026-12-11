import { Link } from "react-router-dom";
import Button from "../../ui/Button";
import { HOME } from "../../../utils/labels.js";
import { BookmarkIcon, ClockIcon } from "./icons.jsx";
import styles from "./LoginPromoCard.module.css";

// loginTo, signupTo: 로그인·회원가입 이동 주소
// pending: 로그인 확인 중이면 보이지 않게 두고 자리만 차지한다 (비로그인 카드가 잠깐 보였다 바뀌지 않게)
export default function LoginPromoCard({
  loginTo = "#",
  signupTo = "#",
  pending = false,
}) {
  const { login } = HOME;

  return (
    <>
      {/* 웹: 오른쪽 카드 */}
      <aside
        className={`${styles.card} ${pending ? styles.pending : ""}`}
        aria-label={login.loginButton}
        aria-hidden={pending || undefined}
      >
        <p className={styles.lead}>
          <span className={styles.leadLine}>{login.leadTop}</span>
          <strong className={styles.leadStrong}>{login.leadStrong}</strong>
          {login.leadRest}
        </p>
        <p className={styles.description}>
          {login.descriptionLines.map((line) => (
            <span key={line} className={styles.leadLine}>
              {line}
            </span>
          ))}
        </p>

        <ul className={styles.tiles}>
          <li className={styles.tile}>
            <BookmarkIcon className={styles.tileIcon} />
            <span className={styles.tileLabel}>{login.saved}</span>
          </li>
          <li className={styles.tile}>
            <ClockIcon className={styles.tileIcon} />
            <span className={styles.tileLabel}>{login.deadline}</span>
          </li>
        </ul>

        <Button as={Link} to={loginTo} size="lg" className={styles.loginButton}>
          {login.loginButton}
        </Button>
        <p className={styles.signup}>
          {login.noAccount}{" "}
          <Link to={signupTo} className={styles.signupLink}>
            {login.signup}
          </Link>
        </p>
      </aside>

      {/* 모바일: 정책 찾기 버튼 아래 한 줄 안내 */}
      <p
        className={`${styles.mobileNote} ${pending ? styles.pending : ""}`}
        aria-hidden={pending || undefined}
      >
        {login.mobileNote}{" "}
        <Link to={loginTo} className={styles.mobileLink}>
          {login.loginButton}
        </Link>
      </p>
    </>
  );
}
