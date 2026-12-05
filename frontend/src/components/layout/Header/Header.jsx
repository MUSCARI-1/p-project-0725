import { useId, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import Button from "../../ui/Button";
import PageContainer from "../PageContainer";
import styles from "./Header.module.css";

const MENUS = [
  { key: "intro", label: "서비스 소개", to: "/" },
  { key: "home", label: "서비스 홈", to: "/home" },
  { key: "find", label: "정책 찾기", to: "/find" },
  { key: "results", label: "추천 결과", to: "/results" },
  { key: "chat", label: "AI 상담", to: "/chat" },
];

export default function Header({ isLoggedIn = false, activeMenu, onLogout }) {
  const navigate = useNavigate();
  const searchId = useId();
  const [query, setQuery] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className={styles.header}>
      <PageContainer as="div" className={styles.inner}>
        <div className={styles.topRow}>
          <Link
            to="/"
            className={styles.logo}
            aria-label="1934 서비스 소개로 이동"
          >
            <span className={styles.logoMark} aria-hidden="true" />
            <span className={styles.logoText}>1934</span>
          </Link>

          <div className={styles.actions}>
            <form role="search" className={styles.search} onSubmit={handleSubmit}>
              <label htmlFor={searchId} className={styles.srOnly}>
                정책 검색
              </label>
              <input
                id={searchId}
                type="text"
                className={styles.searchInput}
                placeholder="정책 이름으로 검색"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <button
                type="submit"
                className={styles.searchButton}
                aria-label="검색"
              >
                <Search size={18} aria-hidden="true" />
              </button>
            </form>

            {isLoggedIn ? (
              <Button variant="secondary" size="md" onClick={onLogout}>
                로그아웃
              </Button>
            ) : (
              <Button as={Link} to="/login" variant="secondary" size="md">
                로그인
              </Button>
            )}
          </div>
        </div>

        <nav aria-label="주 메뉴" className={styles.menu}>
          {MENUS.map((menu) => {
            const isActive = activeMenu === menu.key;
            return (
              <Link
                key={menu.key}
                to={menu.to}
                data-label={menu.label}
                className={`${styles.menuLink} ${isActive ? styles.isActive : ""}`}
                aria-current={isActive ? "page" : undefined}
              >
                {menu.label}
              </Link>
            );
          })}
        </nav>
      </PageContainer>
    </header>
  );
}
