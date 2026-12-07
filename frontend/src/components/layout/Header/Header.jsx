import { useEffect, useId, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import Button from "../../ui/Button";
import useRecentSearches from "../../../hooks/useRecentSearches.js";
import { ROUTES } from "../../../utils/routes.js";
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
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const { add: addRecentSearch } = useRecentSearches();
  // 검색 결과 화면에서는 현재 검색어를 입력창에 보여 준다
  const currentQuery = pathname === ROUTES.search ? (searchParams.get("q") ?? "") : "";
  const [query, setQuery] = useState(currentQuery);

  // 주소의 검색어가 바뀌면(뒤로가기, 최근 검색어 칩 등) 입력창도 맞춘다
  useEffect(() => {
    setQuery(currentQuery);
  }, [currentQuery]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    addRecentSearch(trimmed);
    navigate(ROUTES.searchByQuery(trimmed));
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
