// 로그인·회원가입 입력 검사. 브라우저에서 바로 알 수 있는 것만 본다.
// 이미 가입된 이메일, 틀린 비밀번호는 서버가 알려 준다.
import { AUTH } from "./labels.js";

// 백엔드(backend/app/services/validators.py)와 같은 기준
export const EMAIL_MAX_LENGTH = 255;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const NICKNAME_MAX_LENGTH = 50;

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// 아래 함수들은 문제가 없으면 빈 문자열, 있으면 화면에 보여 줄 문구를 돌려준다
export function validateEmail(value) {
  const email = value.trim();
  if (!email) return AUTH.errors.emailRequired;
  if (!EMAIL_PATTERN.test(email)) return AUTH.errors.emailInvalid;
  return "";
}

// 로그인: 길이는 서버가 판단하므로 비었는지만 본다
export function validatePasswordRequired(value) {
  return value ? "" : AUTH.errors.passwordRequired;
}

// 회원가입: 새 비밀번호는 8자 이상
export function validateNewPassword(value) {
  if (!value) return AUTH.errors.passwordRequired;
  if (value.length < PASSWORD_MIN_LENGTH) return AUTH.errors.passwordTooShort;
  return "";
}

export function validatePasswordConfirm(password, confirm) {
  if (!confirm) return AUTH.errors.passwordConfirmRequired;
  if (password !== confirm) return AUTH.errors.passwordMismatch;
  return "";
}
