import { Link } from "react-router-dom";
import PageLayout from "../../../../components/layout/PageLayout";
import PageContainer from "../../../../components/layout/PageContainer";
import { MYPAGE } from "../../../../utils/labels.js";
import { ROUTES } from "../../../../utils/routes.js";
import styles from "./MyPageLayout.module.css";

const MENU = [
  { key: "saved", to: ROUTES.mypageSaved, label: MYPAGE.menu.saved },
  { key: "alerts", to: ROUTES.mypageAlerts, label: MYPAGE.menu.alerts },
  { key: "profile", to: ROUTES.mypageProfile, label: MYPAGE.menu.profile },
];

// 마이페이지 공통 틀: 웹은 왼쪽 메뉴, 모바일은 위쪽 탭
// active: "saved" | "alerts" | "profile"
// user: { nickname, email } / counts: { saved, alerts }
// 로그아웃 버튼은 화면만 있다 (동작은 다음 단계에서 연결)
export default function MyPageLayout({ active, user, counts, children }) {
  const displayName = user.nickname || user.email.split("@")[0];
  const initial = Array.from(displayName)[0];
  const countOf = { saved: counts.saved, alerts: counts.alerts };

  return (
    <PageLayout activeMenu="mypage">
      <PageContainer className={styles.page}>
        <h1 className={styles.title}>{MYPAGE.title}</h1>

        <div className={styles.body}>
          <div className={styles.side}>
            <section className={styles.profile}>
              <div className={styles.identity}>
                <span className={styles.avatar} aria-hidden="true">
                  {initial}
                </span>
                <div className={styles.info}>
                  <p className={styles.name}>
                    {displayName}
                    {MYPAGE.nameSuffix}
                  </p>
                  <p className={styles.email}>{user.email}</p>
                </div>
                {/* 모바일에는 헤더에 로그아웃이 없어서 프로필 카드에 둔다 */}
                <button type="button" className={styles.logoutCompact}>
                  {MYPAGE.menu.logout}
                </button>
              </div>

              <ul className={styles.summary}>
                <li className={styles.summaryItem}>
                  <Link to={ROUTES.mypageSaved} className={styles.summaryLink}>
                    <span className={styles.summaryCount}>{counts.saved}</span>
                    <span className={styles.summaryLabel}>
                      {MYPAGE.summary.saved}
                    </span>
                  </Link>
                </li>
                <li className={styles.summaryItem}>
                  <Link to={ROUTES.mypageAlerts} className={styles.summaryLink}>
                    <span className={styles.summaryCount}>{counts.alerts}</span>
                    <span className={styles.summaryLabel}>
                      {MYPAGE.summary.alerts}
                    </span>
                  </Link>
                </li>
              </ul>
            </section>

            <nav aria-label={MYPAGE.menuLabel} className={styles.menu}>
              <ul className={styles.menuList}>
                {MENU.map(({ key, to, label }) => {
                  const isActive = active === key;
                  const count = countOf[key];
                  return (
                    <li key={key}>
                      <Link
                        to={to}
                        className={`${styles.menuLink} ${isActive ? styles.isActive : ""}`}
                        aria-current={isActive ? "page" : undefined}
                      >
                        <span>{label}</span>
                        <span
                          className={styles.menuCount}
                          aria-hidden={count === undefined}
                        >
                          {count ?? "›"}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <div className={styles.logoutRow}>
                <button type="button" className={styles.logoutButton}>
                  {MYPAGE.menu.logout}
                </button>
              </div>
            </nav>
          </div>

          <div className={styles.content}>{children}</div>
        </div>
      </PageContainer>
    </PageLayout>
  );
}
