import { BrowserRouter, Routes, Route } from "react-router-dom";
import LandingPage from "./pages/entry/LandingPage";
import HomePage from "./pages/entry/HomePage";
import SearchPage from "./pages/entry/SearchPage";
import NotFoundPage from "./pages/entry/NotFoundPage.jsx";
import LoginPage from "./pages/account/LoginPage";
import SignupPage from "./pages/account/SignupPage";
import RequireAuth from "./components/layout/RequireAuth";
import MyPageLayout from "./pages/account/MyPage/MyPageLayout";
import MyPageSavedPage from "./pages/account/MyPage/SavedPage";
import MyPageAlertsPage from "./pages/account/MyPage/AlertsPage";
import MyPageProfilePage from "./pages/account/MyPage/ProfilePage";
import ApiTestPage from "./pages/dev/ApiTestPage.jsx";
import ComponentsPage from "./pages/dev/ComponentsPage.jsx";
import PolicyComponentsPage from "./pages/dev/PolicyComponentsPage.jsx";
import FindPage from "./pages/judge/FindPage";
import ResultsPage from "./pages/judge/ResultsPage";
import PolicyDetailPage from "./pages/judge/PolicyDetailPage";
import ChatPage from "./pages/judge/ChatPage";
import { JudgeProvider } from "./contexts/JudgeContext.jsx";
import { AuthProvider } from "./contexts/AuthContext.jsx";

export default function App() {
  return (
    // v7에서 기본이 될 동작을 미리 켜서 콘솔 경고를 없앰
    <BrowserRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider>
        <JudgeProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/home" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route element={<RequireAuth />}>
              <Route element={<MyPageLayout />}>
                <Route path="/mypage/saved" element={<MyPageSavedPage />} />
                <Route path="/mypage/alerts" element={<MyPageAlertsPage />} />
                <Route path="/mypage/profile" element={<MyPageProfilePage />} />
              </Route>
            </Route>
            <Route path="/dev/api-test" element={<ApiTestPage />} />
            <Route path="/dev/components" element={<ComponentsPage />} />
            <Route
              path="/dev/components/policy"
              element={<PolicyComponentsPage />}
            />
            <Route path="/find" element={<FindPage />} />
            <Route path="/results" element={<ResultsPage />} />
            <Route path="/policies/:policyId" element={<PolicyDetailPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/chat/:policyId" element={<ChatPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </JudgeProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
