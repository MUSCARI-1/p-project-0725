import { Link } from "react-router-dom";
import Button from "../../ui/Button";
import { HOME } from "../../../utils/labels.js";
import { ROUTES } from "../../../utils/routes.js";
import { BookmarkIcon, ClockIcon } from "../LoginPromoCard/icons.jsx";
import styles from "./MemberCard.module.css";

// 로그인 상태의 홈 오른쪽 카드 (피그마 「01-1 홈 · 로그인 후」). 틀은 LoginPromoCard와 같다.
// nickname: 없으면 "안녕하세요!"
// savedCount, deadlineCount: 타일 오른쪽 위 "N건". 숫자가 아니면(아직 모름) 숨긴다
// onLogout: 아래 링크 줄의 "로그아웃"
export default function MemberCard({
  nickname,
  savedCount,
  deadlineCount,
  onLogout,
}) {
  const { member } = HOME;

  const tiles = [
    {
      key: "saved",
      label: member.saved,
      Icon: BookmarkIcon,
      count: savedCount,
      to: ROUTES.mypageSaved,
    },
    {
      key: "deadline",
      label: member.deadline,
      Icon: ClockIcon,
      count: deadlineCount,
      to: ROUTES.mypageAlerts,
    },
  ];

  const accountLinks = [
    // TODO: 알림 설정 화면(/settings/alerts)이 생기면 그 주소로 바꾼다. 지금은 마이페이지의 마감 알림 화면
    { key: "alerts", label: member.alerts, to: ROUTES.mypageAlerts },
    { key: "profile", label: member.profile, to: ROUTES.mypageProfile },
    { key: "logout", label: member.logout, onClick: onLogout },
  ];

  const greeting = nickname ? (
    <>
      {member.greetingPrefix}
      <strong className={styles.leadStrong}>{nickname}</strong>
      {member.greetingSuffix}
    </>
  ) : (
    member.greetingNoName
  );

  return (
    <>
      <aside className={styles.card} aria-label={member.cardLabel}>
        <p className={styles.lead}>
          <span className={styles.leadLine}>{greeting}</span>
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
          {tiles.map(({ key, label, Icon, count, to }) => (
            <li key={key}>
              <Link to={to} className={styles.tile}>
                <Icon className={styles.tileIcon} />
                <span className={styles.tileLabel}>{label}</span>
                {typeof count === "number" && (
                  <span className={styles.tileCount}>
                    {member.count(count)}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>

        <Button
          as={Link}
          to={ROUTES.mypageSaved}
          size="lg"
          className={styles.mypageButton}
        >
          {member.mypage}
        </Button>

        <nav aria-label={member.linksLabel}>
          <ul className={styles.links}>
            {accountLinks.map(({ key, label, to, onClick }) => (
              <li key={key} className={styles.linkItem}>
                {to ? (
                  <Link to={to} className={styles.link}>
                    {label}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className={styles.link}
                    onClick={onClick}
                  >
                    {label}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      {/* 모바일: 카드가 숨겨지고 헤더에도 로그아웃이 없어서, 정책 찾기 버튼 아래에 한 줄로 둔다 */}
      <p className={styles.mobileNote}>
        {greeting} ·{" "}
        <button
          type="button"
          className={styles.mobileLogout}
          onClick={onLogout}
        >
          {member.logout}
        </button>
      </p>
    </>
  );
}
