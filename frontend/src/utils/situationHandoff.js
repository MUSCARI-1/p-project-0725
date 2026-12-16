// 홈에서 입력한 상황 문장을 AI 상담(/chat)으로 넘기는 코드를 한 곳에 모은다.
// 문장은 라우터 state의 question으로 넘기고, 상담 화면이 받아서 첫 질문으로 바로 보낸다.
// (홈의 AI 예시 질문과 같은 방식이다. 받는 쪽은 ChatPage의 location.state.question)
// 비어 있으면 질문 없이 상담 화면만 연다.
import { ROUTES } from "./routes.js";

export function goToChat(navigate, text) {
  const question = text.trim();
  if (question) {
    navigate(ROUTES.chat, { state: { question } });
    return;
  }
  navigate(ROUTES.chat);
}
