import Header from "../Header";
import Footer from "../Footer";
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
      {/* TODO: MobileTabBar는 여기에 추가 (Footer 앞 또는 뒤는 그때 결정) */}
      <Footer />
    </div>
  );
}
