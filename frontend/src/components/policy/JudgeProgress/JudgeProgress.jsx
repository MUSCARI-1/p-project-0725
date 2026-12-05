import { LoaderCircle } from "lucide-react";
import styles from "./JudgeProgress.module.css";

// 추천 결과를 불러오는 동안 보여 주는 진행 막대
// done/total: AI 판정이 끝난 정책 수 / 전체 (모르면 생략)
export default function JudgeProgress({
  message = "AI가 정책 원문과 내 조건을 비교하고 있어요",
  done,
  total,
  className,
}) {
  const hasCount = typeof done === "number" && typeof total === "number";
  const status = hasCount
    ? `규칙 판정 완료 · AI 판정 중 (${done}/${total})`
    : "규칙 판정 완료 · AI가 판정하는 중이에요";

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      role="status"
      aria-live="polite"
    >
      <p className={styles.message}>
        <LoaderCircle className={styles.spinner} aria-hidden="true" />
        {message}
      </p>
      <p className={styles.status}>{status}</p>
    </div>
  );
}
