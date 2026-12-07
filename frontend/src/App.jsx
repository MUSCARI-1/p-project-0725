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
import FindPage from "./pages/judge/FindPage";
import ResultsPage from "./pages/judge/ResultsPage";
import PolicyDetailPage from "./pages/judge/PolicyDetailPage";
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
    </BrowserRouter>
  );
}
