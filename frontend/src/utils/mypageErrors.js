import { AUTH, MYPAGE } from "./labels.js";

// 마이페이지 API 오류 → 화면에 보여 줄 문구
// 400은 서버가 사람이 읽을 수 있는 message를 주므로 그대로 쓴다 (예: 탈퇴 비밀번호 틀림은 401이 아니라 400이다)
// fallbackKey: 그 밖의 오류일 때 쓸 MYPAGE.errors의 키
export function toMyPageMessage(error, fallbackKey = "common") {
  if (error?.status === 400 && error.message) return error.message;
  if (error?.status === 429) return AUTH.serverErrors.tooManyRequests;
  return MYPAGE.errors[fallbackKey] ?? MYPAGE.errors.common;
}
