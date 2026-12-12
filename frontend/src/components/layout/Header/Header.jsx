import { useEffect, useId, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import Button from "../../ui/Button";
import useRecentSearches from "../../../hooks/useRecentSearches.js";
import { HEADER } from "../../../utils/labels.js";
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

// isAuthLoading: 저장된 로그인 정보를 확인하는 중. 로그인/로그아웃 버튼이 바뀌며 깜빡이지 않게 자리만 잡아 둔다
export default function Header({
  isLoggedIn = false,
  isAuthLoading = false,
  activeMenu,
  onLogout,
}) {
  const navigate = useNavigate();
  const searchId = useId();
  const { pathname, search } = useLocation();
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

  // 로그인/로그아웃/확인 중 버튼. 웹(.actions)과 모바일(.mobileAuth) 자리에 같은 모양으로 둔다
  const authButton = isAuthLoading ? (
    <Button
      variant="secondary"
      size="md"
      className={styles.authPending}
      aria-hidden="true"
      tabIndex={-1}
      disabled
    >
      {HEADER.logout}
    </Button>
  ) : isLoggedIn ? (
    <Button variant="secondary" size="md" onClick={onLogout}>
      {HEADER.logout}
    </Button>
  ) : (
    // 로그인하면 지금 보던 화면으로 돌아오도록 현재 주소를 넘긴다
    <Button
      as={Link}
      to="/login"
      state={{ from: `${pathname}${search}` }}
      variant="secondary"
      size="md"
    >
      {HEADER.login}
    </Button>
  );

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

            {authButton}
          </div>

          {/* 모바일(767px 이하)에서만 보이는 로그인/로그아웃 버튼. 웹에서는 .actions가 대신한다 */}
          <div className={styles.mobileAuth}>{authButton}</div>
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
