import { useState } from "react";
import { Link } from "react-router-dom";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import TextField from "../../../components/ui/TextField";
import Button from "../../../components/ui/Button";
import { signup } from "../../../api.js";
import { AUTH } from "../../../utils/labels.js";
import { ROUTES } from "../../../utils/routes.js";
import { toAuthError } from "../../../utils/authErrors.js";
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

// 입력값은 이 컴포넌트 안에서만 들고 있다. 로그인 상태 저장과 성공 후 이동은 다음 단계(AuthContext)에서 붙인다
export default function SignupPage() {
  const text = AUTH.signup;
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
      // TODO(다음 단계): result = { token, user }를 AuthContext에 저장하고 성공 후 화면으로 이동
      void result;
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
          <Link to={ROUTES.login} className={styles.switchLink}>
            {text.switchLink}
          </Link>
        </p>
      </PageContainer>
    </PageLayout>
  );
}
