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
