// 로그인·회원가입을 마치고 돌아갈 곳.
// 로그인 버튼을 누른 화면이 location.state.from에 담겨 오면 그곳으로, 없으면 서비스 홈으로 보낸다.
import { ROUTES } from "./routes.js";

export function getRedirectTarget(state) {
  const from = state?.from;
  const isInternalPath =
    typeof from === "string" && from.startsWith("/") && !from.startsWith("//");
  // 로그인·회원가입 화면으로 다시 돌려보내면 계속 맴돌게 되므로 제외
  const isAuthPage = [ROUTES.login, ROUTES.signup].some(
    (path) => from === path || from?.startsWith(`${path}?`),
  );
  return isInternalPath && !isAuthPage ? from : ROUTES.home;
}
