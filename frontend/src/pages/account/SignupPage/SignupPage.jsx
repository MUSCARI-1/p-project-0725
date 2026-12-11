import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import TextField from "../../../components/ui/TextField";
import Button from "../../../components/ui/Button";
import { signup } from "../../../api.js";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import { AUTH } from "../../../utils/labels.js";
import { ROUTES } from "../../../utils/routes.js";
import { toAuthError } from "../../../utils/authErrors.js";
import { getRedirectTarget } from "../../../utils/authRedirect.js";
import {
  EMAIL_MAX_LENGTH,
  NICKNAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  validateEmail,
  validateNewPassword,
  validatePasswordConfirm,
} from "../../../utils/authValidation.js";
import styles from "./SignupPage.module.css";

const EMPTY_VALUES = {
  email: "",
  password: "",
  passwordConfirm: "",
  nickname: "",
};

// 입력값은 이 컴포넌트 안에서만 들고 있다.
// 성공하면 AuthContext에 로그인 상태를 저장하고, 로그인 버튼을 누르기 전 화면(없으면 서비스 홈)으로 돌아간다
export default function SignupPage() {
  const text = AUTH.signup;
  const { login: saveLogin, isLoggedIn, isAuthLoading } = useAuth();
  const location = useLocation();
  const redirectTo = getRedirectTarget(location.state);
  const [values, setValues] = useState(EMPTY_VALUES);
  const [errors, setErrors] = useState({});
  // 화면 전체에 보여 줄 오류 (요청 횟수 초과, 서버 오류 등)
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    // 고치기 시작하면 그 칸의 오류는 지운다
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    const form = event.currentTarget;
    const nextErrors = {
      email: validateEmail(values.email),
      password: validateNewPassword(values.password),
      passwordConfirm: validatePasswordConfirm(
        values.password,
        values.passwordConfirm,
      ),
    };
    setErrors(nextErrors);
    setFormError("");
    // 오류가 있으면 첫 번째 칸으로 포커스를 옮겨 바로 고칠 수 있게 함
    const firstInvalid = Object.keys(nextErrors).find(
      (name) => nextErrors[name],
    );
    if (firstInvalid) {
      form.elements.namedItem(firstInvalid)?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signup({
        email: values.email.trim(),
        password: values.password,
        // 선택 항목: 비어 있으면 api.js가 보내지 않는다
        nickname: values.nickname.trim(),
      });
      // 로그인 상태가 되면 아래 isLoggedIn 처리가 redirectTo로 이동시킨다
      saveLogin(result);
    } catch (error) {
      const { field, message } = toAuthError(error);
      // 이메일·닉네임은 남기고 비밀번호만 비운 뒤 다시 입력하게 함
      setValues((prev) => ({ ...prev, password: "", passwordConfirm: "" }));
      if (field === "email") {
        // 이미 가입된 이메일: 이메일 칸 아래에 알려 줌
        setErrors((prev) => ({ ...prev, email: message }));
        form.elements.namedItem("email")?.focus();
      } else {
        setFormError(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // 이미 로그인한 상태(또는 방금 로그인·가입에 성공)면 이 화면 대신 원래 가려던 곳으로 보냄.
  // 뒤로 가기에서 이 화면이 다시 나오지 않게 replace로 이동한다
  if (isLoggedIn) return <Navigate to={redirectTo} replace />;
  // 저장된 로그인 정보를 확인하는 동안에는 폼이 잠깐 보였다 사라지지 않게 비워 둔다
  if (isAuthLoading) {
    return (
      <PageLayout>
        <PageContainer />
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <PageContainer narrow className={styles.card}>
        <h1 className={styles.title}>{text.title}</h1>
        <p className={styles.description}>{text.description}</p>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <TextField
            label={text.email.label}
            name="email"
            type="email"
            autoComplete="email"
            placeholder={text.email.placeholder}
            helper={text.email.helper}
            maxLength={EMAIL_MAX_LENGTH}
            required
            value={values.email}
            onChange={handleChange}
            error={errors.email}
          />
          <TextField
            label={text.password.label}
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder={text.password.placeholder}
            helper={text.password.helper}
            maxLength={PASSWORD_MAX_LENGTH}
            required
            value={values.password}
            onChange={handleChange}
            error={errors.password}
          />
          <TextField
            label={text.passwordConfirm.label}
            name="passwordConfirm"
            type="password"
            autoComplete="new-password"
            placeholder={text.passwordConfirm.placeholder}
            maxLength={PASSWORD_MAX_LENGTH}
            required
            value={values.passwordConfirm}
            onChange={handleChange}
            error={errors.passwordConfirm}
          />
          <TextField
            label={text.nickname.label}
            name="nickname"
            type="text"
            autoComplete="nickname"
            placeholder={text.nickname.placeholder}
            helper={text.nickname.helper}
            maxLength={NICKNAME_MAX_LENGTH}
            value={values.nickname}
            onChange={handleChange}
          />
          {/* 비어 있을 때도 그려 둬야 화면 읽기 프로그램이 나중에 생긴 글자를 읽는다 */}
          <p className={styles.formError} aria-live="polite">
            {formError}
          </p>
          <Button
            type="submit"
            size="lg"
            className={styles.submit}
            isLoading={isSubmitting}
          >
            {text.submit}
          </Button>
        </form>

        <p className={styles.switch}>
          {text.switchPrompt}
          <Link
            to={ROUTES.login}
            state={location.state}
            className={styles.switchLink}
          >
            {text.switchLink}
          </Link>
        </p>
      </PageContainer>
    </PageLayout>
  );
}
