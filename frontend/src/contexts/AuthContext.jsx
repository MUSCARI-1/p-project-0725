import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getMe } from "../api.js";

// 로그인 상태를 앱 전체에서 쓰는 Context.
//   const { user, token, isLoggedIn, isAuthLoading, login, logout } = useAuth();
// - user: { id, email, nickname } (비로그인이거나 확인 중이면 null)
// - token: API 요청 때 getMe(token)처럼 넘기는 값 (비로그인이면 null)
// - isAuthLoading: 앱을 열 때 저장된 토큰이 유효한지 확인하는 중 (이 동안은 로그인 여부를 아직 모름)
// - isSessionExpired: 앱을 열 때 저장된 토큰이 만료·무효라서 지워졌는지 (로그인 화면에서 안내를 띄우는 데 씀)
// - login(응답): signup()/login() API가 돌려준 { token, user }를 그대로 넘긴다
// - logout(): 로그아웃 API가 없어서 토큰과 user만 지운다
const AuthContext = createContext(null);

// 토큰은 새로 고침해도 남도록 localStorage에 둔다 (backend/README.md 참고)
const TOKEN_KEY = "1934.token";

function readToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function writeToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // 저장 공간이 막혀 있어도 이번 방문 동안은 로그인 상태로 쓸 수 있다
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(readToken);
  const [user, setUser] = useState(null);
  // 저장된 토큰이 없으면 확인할 것이 없으므로 처음부터 false
  const [isAuthLoading, setIsAuthLoading] = useState(Boolean(token));
  const [isSessionExpired, setIsSessionExpired] = useState(false);
  // login/logout이 일어나면 올린다. 앱을 열 때 보낸 확인 요청이 늦게 끝나도 그 결과가 덮어쓰지 않게 함
  const sessionRef = useRef(0);

  useEffect(() => {
    if (!token) return undefined;
    const session = sessionRef.current;
    let ignore = false;

    getMe(token)
      .then((me) => {
        if (ignore || session !== sessionRef.current) return;
        setUser({ id: me.id, email: me.email, nickname: me.nickname });
      })
      .catch((error) => {
        if (ignore || session !== sessionRef.current) return;
        // 토큰이 만료됐거나 탈퇴한 계정이면 지운다.
        // 서버가 꺼져 있는 등 네트워크 오류는 토큰이 틀렸다는 뜻이 아니라서 그대로 둔다
        if (error.status === 401) {
          writeToken(null);
          setToken(null);
          setIsSessionExpired(true);
        }
      })
      .finally(() => {
        if (!ignore && session === sessionRef.current) setIsAuthLoading(false);
      });

    return () => {
      ignore = true;
    };
    // 앱을 처음 열 때 한 번만 확인한다 (이후 token 변화는 login/logout이 직접 처리)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(({ token: nextToken, user: nextUser }) => {
    sessionRef.current += 1;
    writeToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setIsAuthLoading(false);
    setIsSessionExpired(false);
  }, []);

  const logout = useCallback(() => {
    sessionRef.current += 1;
    writeToken(null);
    setToken(null);
    setUser(null);
    setIsAuthLoading(false);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isLoggedIn: Boolean(user),
      isAuthLoading,
      isSessionExpired,
      login,
      logout,
    }),
    [user, token, isAuthLoading, isSessionExpired, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth는 AuthProvider 안에서만 쓸 수 있어요.");
  }
  return value;
}
