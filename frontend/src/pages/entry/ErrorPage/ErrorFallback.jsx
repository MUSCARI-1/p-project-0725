import { useEffect, useRef } from "react";
import { BrowserRouter, useLocation } from "react-router-dom";
import ErrorBoundary from "../../../components/layout/ErrorBoundary";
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
// 앱의 라우터는 오류로 사라졌으므로 헤더·푸터가 쓸 라우터를 여기서 따로 만든다.
// 헤더·푸터 자체가 오류 원인이어도 깨지지 않게, 한 번 더 감싸서 내용만 보여 주는 화면으로 바꾼다.
export default function ErrorFallback({ onReset }) {
  return (
    <ErrorBoundary fallback={() => <ErrorPage withLayout={false} />}>
      <BrowserRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <ResetOnNavigate onReset={onReset} />
        <ErrorPage />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
