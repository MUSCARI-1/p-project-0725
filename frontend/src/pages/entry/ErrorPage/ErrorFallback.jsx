import { useEffect, useRef } from "react";
import { BrowserRouter, useLocation } from "react-router-dom";
import ErrorBoundary from "../../../components/layout/ErrorBoundary";
import { AuthProvider } from "../../../contexts/AuthContext.jsx";
import ErrorPage from "./ErrorPage.jsx";

// 다른 주소로 이동하면 오류 상태를 푼다 (뒤로 가기 포함)
function ResetOnNavigate({ onReset }) {
  const { key } = useLocation();
  const firstKey = useRef(key);
  useEffect(() => {
    if (key !== firstKey.current) onReset();
  }, [key, onReset]);
  return null;
}

// 앱 전체를 감싸는 ErrorBoundary가 보여 주는 화면.
// 앱의 라우터와 로그인 상태(AuthProvider)는 오류로 사라졌으므로, 헤더·푸터가 쓸 라우터와 AuthProvider를 여기서 따로 만든다.
// AuthProvider의 토큰 확인(getMe)이 실패해도 오류를 던지지 않고(로그인 안 한 것으로 보거나 토큰을 그대로 둠) 이 화면은 그대로 보인다.
// 헤더·푸터 자체가 오류 원인이어도 깨지지 않게, 한 번 더 감싸서 내용만 보여 주는 화면으로 바꾼다.
export default function ErrorFallback({ onReset }) {
  return (
    <ErrorBoundary fallback={() => <ErrorPage withLayout={false} />}>
      <BrowserRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AuthProvider>
          <ResetOnNavigate onReset={onReset} />
          <ErrorPage />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
