import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import PageContainer from "../PageContainer";
import { FLASH } from "../../../utils/labels.js";
import styles from "./FlashNotice.module.css";

// 화면을 옮기면서 한 번만 보여 주는 안내 (예: 로그인 시간이 지났어요, 탈퇴가 완료됐어요)
// 이동할 때 navigate(주소, { state: { flash: "expired" } })처럼 키를 넘기면 PageLayout 위쪽에 나타난다.
// 키는 labels.js의 FLASH에 있다. 새로 고침해도 다시 나오지 않게, 읽은 뒤에는 주소의 state에서 지운다.
export default function FlashNotice() {
  const { pathname, search, state, key } = useLocation();
  const navigate = useNavigate();
  const [message, setMessage] = useState("");

  useEffect(() => {
    const text = FLASH[state?.flash];
    if (!text) return;
    setMessage(text);
    // 같은 주소로 바꿔 끼우면서 flash만 지운다 (from 같은 다른 값은 그대로 둔다)
    const { flash, ...rest } = state;
    navigate(`${pathname}${search}`, { replace: true, state: rest });
    // 화면을 새로 열 때(key가 바뀔 때)만 읽는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!message) return null;

  return (
    <PageContainer as="div" className={styles.wrap}>
      <div className={styles.notice} role="status">
        <p className={styles.text}>{message}</p>
        <button
          type="button"
          className={styles.close}
          aria-label={FLASH.close}
          onClick={() => setMessage("")}
        >
          <X aria-hidden="true" />
        </button>
      </div>
    </PageContainer>
  );
}
