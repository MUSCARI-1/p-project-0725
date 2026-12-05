import { BrowserRouter, Routes, Route } from "react-router-dom";
import LandingPage from "./pages/entry/LandingPage.jsx";
import HomePage from "./pages/entry/HomePage.jsx";
import SearchPage from "./pages/entry/SearchPage.jsx";
import NotFoundPage from "./pages/entry/NotFoundPage.jsx";
import LoginPage from "./pages/account/LoginPage.jsx";
import SignupPage from "./pages/account/SignupPage.jsx";
import ApiTestPage from "./pages/dev/ApiTestPage.jsx";
import ComponentsPage from "./pages/dev/ComponentsPage.jsx";
import PolicyComponentsPage from "./pages/dev/PolicyComponentsPage.jsx";
import ChatPage from "./pages/judge/ChatPage";
import { JudgeProvider } from "./contexts/JudgeContext.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <JudgeProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/dev/api-test" element={<ApiTestPage />} />
          <Route path="/dev/components" element={<ComponentsPage />} />
          <Route path="/dev/components/policy" element={<PolicyComponentsPage />} />
          {/* TODO: 프론트엔드 팀원 A 담당 - /find, /results, /policies/:policyId */}
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/chat/:policyId" element={<ChatPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </JudgeProvider>
    </BrowserRouter>
  );
}
