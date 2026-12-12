import { useEffect, useRef } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import PageLayout from "../PageLayout";
import PageContainer from "../PageContainer";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import { ROUTES } from "../../../utils/routes.js";

// 로그인한 사용자만 들어갈 수 있는 화면들을 감싸는 라우트용 컴포넌트
//   <Route element={<RequireAuth />}> ...로그인이 필요한 Route들... </Route>
// - 로그인하지 않았으면 로그인 화면으로 보낸다. 지금 주소를 state.from에 담아 두어, 로그인하면 이 화면으로 돌아온다.
// - 저장된 로그인 정보를 확인하는 중(isAuthLoading)에는 기다린다. 새로고침할 때 로그인 화면으로 튕기지 않게 하기 위해서다.
// - 이 화면을 보던 중에 로그아웃되면(로그아웃 버튼, 탈퇴, 토큰 만료) 여기서는 이동시키지 않고 비워 둔다.
//   어디로 갈지는 로그아웃시킨 쪽이 정한다 (홈, 첫 화면, 로그인 화면)
export default function RequireAuth() {
  const { isLoggedIn, isAuthLoading, isSessionExpired } = useAuth();
  const { pathname, search } = useLocation();
  const wasLoggedIn = useRef(false);

  useEffect(() => {
    if (isLoggedIn) wasLoggedIn.current = true;
  }, [isLoggedIn]);

  if (isAuthLoading) {
    return (
      <PageLayout>
        <PageContainer />
      </PageLayout>
    );
  }
  if (isLoggedIn) return <Outlet />;
  if (wasLoggedIn.current) return null;

  // 저장된 로그인 정보가 만료돼서 지워진 경우에는 로그인 화면에 만료 안내를 함께 보낸다
  return (
    <Navigate
      to={ROUTES.login}
      replace
      state={{
        from: `${pathname}${search}`,
        flash: isSessionExpired ? "expired" : undefined,
      }}
    />
  );
}
