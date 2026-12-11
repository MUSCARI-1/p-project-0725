import { useState } from "react";
import { Link } from "react-router-dom";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import TextField from "../../../components/ui/TextField";
import Button from "../../../components/ui/Button";
import { AUTH } from "../../../utils/labels.js";
import { ROUTES } from "../../../utils/routes.js";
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

// 화면만 있는 단계: 입력값은 이 컴포넌트 안에서만 들고 있고, 서버 호출·이동·로그인 저장은 하지 않는다
export default function SignupPage() {
  const text = AUTH.signup;
  const [values, setValues] = useState(EMPTY_VALUES);
  const [errors, setErrors] = useState({});

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    // 고치기 시작하면 그 칸의 오류는 지운다
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {
      email: validateEmail(values.email),
      password: validateNewPassword(values.password),
      passwordConfirm: validatePasswordConfirm(
        values.password,
        values.passwordConfirm,
      ),
    };
    setErrors(nextErrors);
    // 오류가 있으면 첫 번째 칸으로 포커스를 옮겨 바로 고칠 수 있게 함
    const firstInvalid = Object.keys(nextErrors).find(
      (name) => nextErrors[name],
    );
    if (firstInvalid) {
      event.currentTarget.elements.namedItem(firstInvalid)?.focus();
    }
    // TODO: POST /api/auth/signup 연결 (이미 가입된 이메일이면 AUTH.serverErrors.emailTaken을 이메일 칸 오류로 표시)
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
          <Button type="submit" size="lg" className={styles.submit}>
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
