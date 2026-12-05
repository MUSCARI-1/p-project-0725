import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import Header from "../Header";
import Footer from "../Footer";
import MobileTabBar from "../MobileTabBar";
import styles from "./PageLayout.module.css";

export default function PageLayout({
  activeMenu,
  isLoggedIn,
  onLogout,
  children,
}) {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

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
        isLoggedIn={isLoggedIn}
        onLogout={onLogout}
      />
      {children}
      <Footer />
      <MobileTabBar active={activeMenu} />
    </div>
  );
}
