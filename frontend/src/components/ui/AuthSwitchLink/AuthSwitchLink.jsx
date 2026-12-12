import { Link } from "react-router-dom";
import styles from "./AuthSwitchLink.module.css";

// 주 버튼 아래에 오는 보조 링크 줄: "계정이 없나요? 회원가입"
// 가운데 정렬, 버튼과의 간격은 --space-4. 문구는 각 화면이 labels.js에서 넘긴다
// prompt: 안내 문구 / linkLabel: 링크 문구 / to: 이동 주소
// state: 이동할 때 넘길 값 (로그인 후 원래 화면으로 돌아오는 location.state 등)
// className: 위치 보정이 필요할 때만 (예: margin)
export default function AuthSwitchLink({
  prompt,
  linkLabel,
  to,
  state,
  className,
}) {
  const classNames = [styles.root, className].filter(Boolean).join(" ");

  return (
    <p className={classNames}>
      {prompt}{" "}
      <Link to={to} state={state} className={styles.link}>
        {linkLabel}
      </Link>
    </p>
  );
}
