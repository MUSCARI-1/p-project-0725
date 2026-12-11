import { ERROR_PAGE } from "../../../../utils/labels.js";
import styles from "./ErrorHelp.module.css";

// 오류 화면 아래 "이런 경우 확인해 보세요" 안내 상자 (ErrorPage에서만 사용)
export default function ErrorHelp({ code }) {
  return (
    <section className={styles.root} aria-labelledby="error-help-title">
      <h2 id="error-help-title" className={styles.title}>
        {ERROR_PAGE.helpTitle}
      </h2>
      <ul className={styles.list}>
        {ERROR_PAGE.helpItems.map((item) => (
          <li key={item} className={styles.item}>
            {item}
          </li>
        ))}
      </ul>
      <p className={styles.code}>
        {ERROR_PAGE.codeLabel}: {code}
      </p>
    </section>
  );
}
