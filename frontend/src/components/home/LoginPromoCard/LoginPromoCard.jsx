import { Link } from "react-router-dom";
import Button from "../../ui/Button";
import { HOME } from "../../../utils/labels.js";
import { BookmarkIcon, ClockIcon } from "./icons.jsx";
import styles from "./LoginPromoCard.module.css";

// loginTo, signupTo: 이동 연결은 3단계에서 넣는다 (지금은 모양만)
export default function LoginPromoCard({ loginTo = "#", signupTo = "#" }) {
  const { login } = HOME;

  return (
    <>
      {/* 웹: 오른쪽 카드 */}
      <aside className={styles.card} aria-label={login.loginButton}>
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
      <p className={styles.mobileNote}>
        {login.mobileNote}{" "}
        <Link to={loginTo} className={styles.mobileLink}>
          {login.loginButton}
        </Link>
      </p>
    </>
  );
}
