import { Link } from "react-router-dom";
import { House, Search, List, MessageSquare, User } from "lucide-react";
import styles from "./MobileTabBar.module.css";

const TABS = [
  { key: "home", label: "홈", to: "/home", Icon: House },
  { key: "find", label: "정책 찾기", to: "/find", Icon: Search },
  { key: "results", label: "추천 결과", to: "/results", Icon: List },
  { key: "chat", label: "AI 상담", to: "/chat", Icon: MessageSquare },
  { key: "mypage", label: "내 정보", to: "/mypage/saved", Icon: User },
];

export default function MobileTabBar({ active }) {
  return (
    <nav aria-label="하단 메뉴" className={styles.nav}>
      {TABS.map(({ key, label, to, Icon }) => {
        const isActive = active === key;
        return (
          <Link
            key={key}
            to={to}
            className={`${styles.tab} ${isActive ? styles.isActive : ""}`}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon size={20} strokeWidth={isActive ? 2 : 1.5} aria-hidden="true" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
