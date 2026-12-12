import { useCallback, useEffect, useRef, useState } from "react";
import { getToday } from "../api.js";
import { useAuth } from "../contexts/AuthContext.jsx";
import useSessionExpired from "./useSessionExpired.js";

const LOADING = { status: "loading", data: null };

// 홈의 "오늘의 추천"(GET /api/me/today). token이 있을 때만 부르고, token이 바뀌면 다시 부른다.
// 결과에 어느 token의 것인지 적어 두고 지금 token과 다르면 "loading"으로 돌려준다.
// 그래서 다른 계정으로 바꿔 로그인해도 앞 계정의 결과가 한순간도 보이지 않는다.
// status: "loading" | "error" | "success" / reload(): 이 API만 다시 부르기
export default function useToday(token) {
  const { isLoggedIn } = useAuth();
  const handleExpired = useSessionExpired();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  // 응답이 왔을 때의 값을 읽기 위한 ref (바뀌었다고 다시 부르지 않는다)
  const latest = useRef({});
  latest.current = { isLoggedIn, handleExpired };

  useEffect(() => {
    setResult(null);
    if (!token) return undefined;
    let ignore = false;

    getToday(token)
      .then((data) => {
        if (!ignore) setResult({ token, status: "success", data });
      })
      .catch((error) => {
        if (ignore) return;
        // 보던 중에 토큰이 만료되면 로그인 화면으로 보낸다.
        // 앱을 열며 로그인을 확인하는 중의 401은 AuthContext가 처리한다 (비로그인 홈이 된다)
        if (latest.current.isLoggedIn && latest.current.handleExpired(error)) return;
        setResult({ token, status: "error", data: null });
      });

    return () => {
      ignore = true;
    };
  }, [token, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const current = result && result.token === token ? result : LOADING;

  return { status: current.status, data: current.data, reload };
}
