import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import PageLayout from "../../../../components/layout/PageLayout";
import PageContainer from "../../../../components/layout/PageContainer";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { MYPAGE } from "../../../../utils/labels.js";
import { ROUTES } from "../../../../utils/routes.js";
import useMyPageData from "./useMyPageData.js";
import styles from "./MyPageLayout.module.css";

const MENU = [
  { key: "saved", to: ROUTES.mypageSaved, label: MYPAGE.menu.saved },
  { key: "alerts", to: ROUTES.mypageAlerts, label: MYPAGE.menu.alerts },
  { key: "profile", to: ROUTES.mypageProfile, label: MYPAGE.menu.profile },
];

// 마이페이지 공통 틀: 웹은 왼쪽 메뉴, 모바일은 위쪽 탭
// 세 화면(저장한 정책·마감 알림 신청·내 정보 수정)이 이 틀 안에 들어가고,
// 이름·개수 같은 공통 데이터는 여기서 한 번만 가져와 화면에 넘긴다 (useMyPage 참고)
const countText = (count) =>
  count === null || count === undefined ? "-" : count;

export default function MyPageLayout() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const data = useMyPageData(token);
  const { me, favorites } = data;

  // 헤더의 로그아웃 버튼과 같다: 로그아웃하고 서비스 홈으로
  const handleLogout = () => {
    logout();
    navigate(ROUTES.home);
  };

  const active = MENU.find((menu) => menu.to === pathname)?.key;
  const user = me.data;
  const displayName = user ? user.nickname || user.email.split("@")[0] : "";
  const initial = Array.from(displayName)[0] ?? "";
  const savedCount = favorites.status === "success" ? favorites.total : null;
  // undefined: 개수가 없는 메뉴(›를 보여 줌), null: 아직 모르는 값(-)
  const countOf = {
    saved: savedCount,
    alerts: favorites.deadlineCount,
    profile: undefined,
  };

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
                  <p className={styles.email}>{user?.email}</p>
                </div>
                {/* 모바일에는 헤더에 로그아웃이 없어서 프로필 카드에 둔다 */}
                <button
                  type="button"
                  className={styles.logoutCompact}
                  onClick={handleLogout}
                >
                  {MYPAGE.menu.logout}
                </button>
              </div>

              <ul className={styles.summary}>
                <li className={styles.summaryItem}>
                  <Link to={ROUTES.mypageSaved} className={styles.summaryLink}>
                    <span className={styles.summaryCount}>
                      {countText(countOf.saved)}
                    </span>
                    <span className={styles.summaryLabel}>
                      {MYPAGE.summary.saved}
                    </span>
                  </Link>
                </li>
                <li className={styles.summaryItem}>
                  <Link to={ROUTES.mypageAlerts} className={styles.summaryLink}>
                    <span className={styles.summaryCount}>
                      {countText(countOf.alerts)}
                    </span>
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
                          {count === undefined ? "›" : countText(count)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <div className={styles.logoutRow}>
                <button
                  type="button"
                  className={styles.logoutButton}
                  onClick={handleLogout}
                >
                  {MYPAGE.menu.logout}
                </button>
              </div>
            </nav>
          </div>

          <div className={styles.content}>
            <Outlet context={data} />
          </div>
        </div>
      </PageContainer>
    </PageLayout>
  );
}
