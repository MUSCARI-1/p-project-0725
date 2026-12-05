import { FOOTER_NOTICE } from "../../../utils/labels.js";
import PageContainer from "../PageContainer";
import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <PageContainer as="div">
        <p className={styles.notice}>{FOOTER_NOTICE}</p>
      </PageContainer>
    </footer>
  );
}
