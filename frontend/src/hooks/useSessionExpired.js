import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.jsx";
import { ROUTES } from "../utils/routes.js";

// 로그인이 필요한 API가 401(토큰 만료·무효)을 돌려줬을 때 쓴다.
//   const handleExpired = useSessionExpired();
//   catch (error) { if (handleExpired(error)) return; ... }
// 401이면 로그아웃하고, 만료 안내와 함께 로그인 화면으로 보낸다 (로그인하면 지금 화면으로 돌아온다).
// true를 돌려주면 처리한 것이니 화면은 따로 오류를 보여 주지 않아도 된다.
// 주의: 탈퇴할 때 비밀번호가 틀린 건 401이 아니라 400이라 여기에 걸리지 않는다
export default function useSessionExpired() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  return useCallback(
    (error) => {
      if (error?.status !== 401) return false;
      logout();
      navigate(ROUTES.login, {
        replace: true,
        state: { from: `${pathname}${search}`, flash: "expired" },
      });
      return true;
    },
    [logout, navigate, pathname, search],
  );
}
