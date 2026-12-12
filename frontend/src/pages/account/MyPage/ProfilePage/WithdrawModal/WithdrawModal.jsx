import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { deleteMe } from "../../../../../api.js";
import Button from "../../../../../components/ui/Button";
import Modal from "../../../../../components/ui/Modal";
import TextField from "../../../../../components/ui/TextField";
import { useAuth } from "../../../../../contexts/AuthContext.jsx";
import useSessionExpired from "../../../../../hooks/useSessionExpired.js";
import { AUTH, MYPAGE } from "../../../../../utils/labels.js";
import { toMyPageMessage } from "../../../../../utils/mypageErrors.js";
import styles from "./WithdrawModal.module.css";

const text = MYPAGE.withdraw;

// 회원 탈퇴 확인 창. 비밀번호를 다시 입력해야 탈퇴할 수 있다 (DELETE /api/me).
// 비밀번호가 틀리면 서버가 401이 아니라 400(INVALID_REQUEST)과 message를 준다. 그 message를 그대로 보여 주고, 로그아웃하지 않는다.
// 탈퇴에 성공하면 토큰을 지우고(logout) 첫 화면(/)으로 보낸다 (백엔드 README 기준). 첫 화면에 "탈퇴가 완료됐어요" 안내가 뜬다.
export default function WithdrawModal({ isOpen, onClose }) {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const handleExpired = useSessionExpired();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const handleClose = () => {
    if (isDeleting) return;
    setPassword("");
    setError("");
    onClose();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isDeleting) return;
    if (!password) {
      setError(AUTH.errors.passwordRequired);
      return;
    }

    setError("");
    setIsDeleting(true);
    try {
      await deleteMe(token, password);
    } catch (failure) {
      setIsDeleting(false);
      // 토큰이 만료된 401만 로그아웃한다. 비밀번호가 틀린 건 400이라 여기로 오지 않는다
      if (handleExpired(failure)) return;
      // 틀린 비밀번호는 그대로 두어 고쳐 입력할 수 있게 한다
      setError(toMyPageMessage(failure, "withdrawFailed"));
      return;
    }

    // 뒤로 가기로 마이페이지에 돌아와도 로그인 화면으로 가도록 이 화면 기록을 첫 화면으로 바꿔 끼운다
    logout();
    navigate("/", { replace: true, state: { flash: "withdrawn" } });
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={text.title}>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <p className={styles.description}>{text.description}</p>
        <TextField
          label={text.password.label}
          hideLabel
          type="password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError("");
          }}
          placeholder={text.password.placeholder}
          autoComplete="current-password"
          error={error}
        />
        <div className={styles.actions}>
          <Button size="lg" onClick={handleClose}>
            {text.cancel}
          </Button>
          <Button
            type="submit"
            variant="secondary"
            size="lg"
            isLoading={isDeleting}
          >
            {text.confirm}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
