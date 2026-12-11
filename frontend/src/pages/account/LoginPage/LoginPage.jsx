import { useState } from "react";
import { Link } from "react-router-dom";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import TextField from "../../../components/ui/TextField";
import Button from "../../../components/ui/Button";
import { login } from "../../../api.js";
import { AUTH } from "../../../utils/labels.js";
import { ROUTES } from "../../../utils/routes.js";
import { toAuthError } from "../../../utils/authErrors.js";
import {
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  validateEmail,
  validatePasswordRequired,
} from "../../../utils/authValidation.js";
import styles from "./LoginPage.module.css";

// 입력값은 이 컴포넌트 안에서만 들고 있다. 로그인 상태 저장과 성공 후 이동은 다음 단계(AuthContext)에서 붙인다
export default function LoginPage() {
  const text = AUTH.login;
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  // 화면 전체에 보여 줄 오류 (로그인 실패, 요청 횟수 초과, 서버 오류 등)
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
      password: validatePasswordRequired(values.password),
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
      const result = await login({
        email: values.email.trim(),
        password: values.password,
      });
      // TODO(다음 단계): result = { token, user }를 AuthContext에 저장하고 성공 후 화면으로 이동
      void result;
    } catch (error) {
      const { message } = toAuthError(error);
      setFormError(message);
      // 이메일은 남기고 비밀번호만 비운 뒤 다시 입력하게 함
      setValues((prev) => ({ ...prev, password: "" }));
      form.elements.namedItem("password")?.focus();
    } finally {
      setIsSubmitting(false);
    }
  };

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
            autoComplete="current-password"
            placeholder={text.password.placeholder}
            maxLength={PASSWORD_MAX_LENGTH}
            required
            value={values.password}
            onChange={handleChange}
            error={errors.password}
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
          <Link to={ROUTES.signup} className={styles.switchLink}>
            {text.switchLink}
          </Link>
        </p>
      </PageContainer>
    </PageLayout>
  );
}
