import { ShieldCheck } from "lucide-react";
import PageContainer from "../../../../components/layout/PageContainer";
import { LANDING } from "../../../../utils/labels.js";
import styles from "./DataTrustSection.module.css";

// 믿을 수 있는 데이터
// policyCountText: "약 4,000건" 같이 이미 만든 정책 수 문구
export default function DataTrustSection({ policyCountText }) {
  const { data } = LANDING;

  return (
    <section>
      <PageContainer as="div" className={styles.inner}>
        <div className={styles.card}>
          <span className={styles.iconBox} aria-hidden="true">
            <ShieldCheck className={styles.icon} />
          </span>
          <div className={styles.text}>
            <p className={styles.eyebrow}>{data.eyebrow}</p>
            <h2 className={styles.title}>{data.title}</h2>
            <p className={styles.description}>{data.description}</p>
          </div>
          <p className={styles.count}>
            <span className={styles.countNumber}>{policyCountText}</span>
            <span className={styles.countCaption}>{data.countCaption}</span>
          </p>
        </div>
      </PageContainer>
    </section>
  );
}
