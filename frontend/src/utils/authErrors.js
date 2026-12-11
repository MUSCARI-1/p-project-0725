// 로그인·회원가입 API가 던진 오류(api.js의 status, code, retryAfter)를 화면 문구로 바꾼다.
import { AUTH } from "./labels.js";

// 돌려주는 값: { field, message }
//   field "email": 이메일 칸 아래에 보여 준다
//   field "form":  화면 전체 오류 영역에 보여 준다
export function toAuthError(error) {
  const text = AUTH.serverErrors;

  if (error.status === 409 || error.code === "EMAIL_TAKEN") {
    return { field: "email", message: text.emailTaken };
  }
  // 이메일이 틀렸는지 비밀번호가 틀렸는지는 서버도 알려 주지 않으므로 구분하지 않는다
  if (error.status === 401) {
    return { field: "form", message: text.loginFailed };
  }
  // error.retryAfter(몇 초 뒤에 다시 되는지)도 오지만 지금은 화면에 보여 주지 않는다
  if (error.status === 429) {
    return { field: "form", message: text.tooManyRequests };
  }
  // 400: 서버가 보낸 message를 그대로 보여 준다
  if (error.status === 400 && error.message) {
    return { field: "form", message: error.message };
  }
  // 그 밖의 오류, 네트워크 오류(서버 꺼짐 등)
  return { field: "form", message: text.common };
}
