import styles from "./SkeletonCard.module.css";

// 추천 결과 카드 자리 표시 (로딩 중)
// 화면 읽기 프로그램에는 JudgeProgress가 상태를 알려 주므로 숨긴다
export default function SkeletonCard({ className }) {
  return (
    <div
      className={[styles.card, className].filter(Boolean).join(" ")}
      aria-hidden="true"
    >
      <div className={styles.info}>
        <span className={`${styles.block} ${styles.badge}`} />
        <span className={`${styles.block} ${styles.title}`} />
        <span className={`${styles.block} ${styles.meta}`} />
      </div>
      <div className={styles.reasons}>
        {[200, 150, 180].map((width) => (
          <span key={width} className={styles.reason}>
            <span className={`${styles.block} ${styles.dot}`} />
            <span className={styles.block} style={{ width }} />
          </span>
        ))}
      </div>
      <span className={`${styles.block} ${styles.button}`} />
    </div>
  );
}
