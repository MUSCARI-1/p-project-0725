import { useEffect } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";
import Header from "../Header";
import Footer from "../Footer";
import FlashNotice from "../FlashNotice";
import MobileTabBar from "../MobileTabBar";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import { ROUTES } from "../../../utils/routes.js";
import styles from "./PageLayout.module.css";

// isLoggedIn, onLogout: 안 넘기면 AuthContext의 로그인 상태를 쓴다. 넘기면 그 값이 우선 (/dev/components 예시용)
export default function PageLayout({
  activeMenu,
  isLoggedIn,
  onLogout,
  children,
}) {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const navigate = useNavigate();
  const auth = useAuth();

  // 로그아웃하면 서비스 홈으로 이동
  const handleLogout = () => {
    auth.logout();
    navigate(ROUTES.home);
  };

  // 다른 화면으로 이동하면(링크, 버튼) 맨 위에서 시작한다.
  // 뒤로·앞으로 가기(POP)는 브라우저가 이전 위치를 되살리게 그대로 둔다.
  // 같은 화면에서 ?뒤(검색 조건)만 바뀔 때는 pathname이 같아 실행되지 않는다.
  useEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
    // pathname이 바뀔 때만 실행 (navigationType은 그때의 값만 읽는다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <div className={styles.layout}>
      <Header
        activeMenu={activeMenu}
        isLoggedIn={isLoggedIn ?? auth.isLoggedIn}
        isAuthLoading={isLoggedIn === undefined && auth.isAuthLoading}
        onLogout={onLogout ?? handleLogout}
      />
      <FlashNotice />
      {children}
      <Footer />
      <MobileTabBar active={activeMenu} />
    </div>
  );
}
