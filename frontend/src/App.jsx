import { BrowserRouter, Routes, Route } from "react-router-dom";
import LandingPage from "./pages/entry/LandingPage.jsx";
import HomePage from "./pages/entry/HomePage.jsx";
import SearchPage from "./pages/entry/SearchPage.jsx";
import NotFoundPage from "./pages/entry/NotFoundPage.jsx";
import LoginPage from "./pages/account/LoginPage.jsx";
import SignupPage from "./pages/account/SignupPage.jsx";
import ApiTestPage from "./pages/dev/ApiTestPage.jsx";
import ComponentsPage from "./pages/dev/ComponentsPage.jsx";

export default function App() {
  return (
    // v7에서 기본이 될 동작을 미리 켜서 콘솔 경고를 없앰
    <BrowserRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/dev/api-test" element={<ApiTestPage />} />
        <Route path="/dev/components" element={<ComponentsPage />} />
        {/* TODO: 프론트엔드 팀원 A 담당 - /find, /results, /policies/:policyId, /chat */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
