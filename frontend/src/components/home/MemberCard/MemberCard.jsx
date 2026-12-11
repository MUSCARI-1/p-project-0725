import { Link } from "react-router-dom";
import { HOME } from "../../../utils/labels.js";
import { BookmarkIcon, ClockIcon } from "../LoginPromoCard/icons.jsx";
import styles from "./MemberCard.module.css";

// 로그인 상태의 홈 오른쪽 카드 (피그마 「01-1 홈 · 로그인 후」). 틀은 LoginPromoCard와 같다.
// nickname: 없으면 "안녕하세요!"
// savedCount, deadlineCount: 타일 오른쪽 위 "N건". 숫자가 아니면(아직 모름) 숨긴다
// onLogout: 아래 링크 줄의 "로그아웃"
// 아래 링크 줄에 알림 설정·내 정보 수정을 넣으려면 accountLinks에 { key, label, to } 를 추가한다 (마이페이지 작업에서)
export default function MemberCard({
  nickname,
  savedCount,
  deadlineCount,
  onLogout,
}) {
  const { member } = HOME;

  const tiles = [
    { key: "saved", label: member.saved, Icon: BookmarkIcon, count: savedCount },
    {
      key: "deadline",
      label: member.deadline,
      Icon: ClockIcon,
      count: deadlineCount,
    },
  ];

  const accountLinks = [
    // 마이페이지 작업에서 추가: { key: "alerts", label: "알림 설정", to: ROUTES.alerts },
    // 마이페이지 작업에서 추가: { key: "profile", label: "내 정보 수정", to: ROUTES.profile },
    { key: "logout", label: member.logout, onClick: onLogout },
  ];

  return (
    <aside className={styles.card} aria-label={member.cardLabel}>
      <p className={styles.lead}>
        <span className={styles.leadLine}>
          {nickname ? (
            <>
              {member.greetingPrefix}
              <strong className={styles.leadStrong}>{nickname}</strong>
              {member.greetingSuffix}
            </>
          ) : (
            member.greetingNoName
          )}
        </span>
        <span className={styles.leadLine}>{member.leadSecond}</span>
      </p>
      <p className={styles.description}>
        {member.descriptionLines.map((line) => (
          <span key={line} className={styles.leadLine}>
            {line}
          </span>
        ))}
      </p>

      <ul className={styles.tiles}>
        {tiles.map(({ key, label, Icon, count }) => (
          <li key={key} className={styles.tile}>
            <Icon className={styles.tileIcon} />
            <span className={styles.tileLabel}>{label}</span>
            {typeof count === "number" && (
              <span className={styles.tileCount}>{member.count(count)}</span>
            )}
          </li>
        ))}
      </ul>

      <nav aria-label={member.linksLabel}>
        <ul className={styles.links}>
          {accountLinks.map(({ key, label, to, onClick }) => (
            <li key={key} className={styles.linkItem}>
              {to ? (
                <Link to={to} className={styles.link}>
                  {label}
                </Link>
              ) : (
                <button type="button" className={styles.link} onClick={onClick}>
                  {label}
                </button>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
