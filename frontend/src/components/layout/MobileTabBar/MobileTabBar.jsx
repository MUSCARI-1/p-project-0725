import { Link } from "react-router-dom";
import { House, Search, List, MessageSquare, User } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import { ROUTES } from "../../../utils/routes.js";
import styles from "./MobileTabBar.module.css";

const TABS = [
  { key: "home", label: "홈", to: "/home", Icon: House },
  { key: "find", label: "정책 찾기", to: "/find", Icon: Search },
  { key: "results", label: "추천 결과", to: "/results", Icon: List },
  { key: "chat", label: "AI 상담", to: "/chat", Icon: MessageSquare },
  { key: "mypage", label: "내 정보", to: ROUTES.mypageSaved, Icon: User },
];

// "내 정보" 탭: 로그인했으면 마이페이지, 아니면 로그인 화면(로그인하면 마이페이지로 이동)
// 로그인 정보를 확인하는 중에는 마이페이지로 보낸다. 거기서 RequireAuth가 확인이 끝나기를 기다린다
export default function MobileTabBar({ active }) {
  const { isLoggedIn, isAuthLoading } = useAuth();
  const needsLogin = !isLoggedIn && !isAuthLoading;

  return (
    <nav aria-label="하단 메뉴" className={styles.nav}>
      {TABS.map(({ key, label, to, Icon }) => {
        const isActive = active === key;
        const isLoginLink = key === "mypage" && needsLogin;
        return (
          <Link
            key={key}
            to={isLoginLink ? ROUTES.login : to}
            state={isLoginLink ? { from: to } : undefined}
            className={`${styles.tab} ${isActive ? styles.isActive : ""}`}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon
              size={20}
              strokeWidth={isActive ? 2 : 1.5}
              aria-hidden="true"
            />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
