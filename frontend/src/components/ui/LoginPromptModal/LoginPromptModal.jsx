import { Link, useLocation } from "react-router-dom";
import { Bookmark, Timer } from "lucide-react";
import Modal from "../Modal";
import Button from "../Button";
import { ROUTES } from "../../../utils/routes.js";
import { LOGIN_PROMPT } from "../../../utils/labels";
import styles from "./LoginPromptModal.module.css";

const ICONS = { save: Bookmark, alarm: Timer };

// 로그아웃 상태에서 저장·알림을 누르면 보여 주는 로그인 안내 팝업.
// 로그인·회원가입 뒤에는 지금 보던 화면(검색어·분야·정렬 포함)으로 돌아온다.
export default function LoginPromptModal({
  isOpen,
  onClose,
  reason = "save",
}) {
  const { pathname, search } = useLocation();
  const text = LOGIN_PROMPT[reason] ?? LOGIN_PROMPT.save;
  const Icon = ICONS[reason] ?? ICONS.save;
  const from = { from: `${pathname}${search}` };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={text.title}>
      <div className={styles.body}>
        <span className={styles.icon} aria-hidden="true">
          <Icon />
        </span>
        <p className={styles.text}>{text.description}</p>
        <div className={styles.actions}>
          <Button as={Link} to={ROUTES.login} state={from} size="lg">
            {LOGIN_PROMPT.login}
          </Button>
          <Button
            as={Link}
            to={ROUTES.signup}
            state={from}
            variant="secondary"
            size="lg"
          >
            {LOGIN_PROMPT.signup}
          </Button>
          <button type="button" className={styles.later} onClick={onClose}>
            {LOGIN_PROMPT.later}
          </button>
        </div>
      </div>
    </Modal>
  );
}
