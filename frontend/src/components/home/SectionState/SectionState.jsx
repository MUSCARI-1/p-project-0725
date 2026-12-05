import Button from "../../ui/Button";
import StatePanel from "../../ui/StatePanel";
import { HOME } from "../../../utils/labels.js";
import styles from "./SectionState.module.css";

// 영역 안의 로딩·오류·없음 표시
// status: "loading" | "error" | "empty"
export default function SectionState({
  status,
  onRetry,
  emptyTitle,
  emptyDescription,
}) {
  if (status === "loading") {
    return (
      <p className={styles.loading} role="status" aria-busy="true">
        {HOME.state.loading}
      </p>
    );
  }

  if (status === "error") {
    return (
      <StatePanel
        kind="error"
        description={HOME.state.errorDescription}
        actions={
          onRetry && (
            <Button variant="secondary" size="md" onClick={onRetry}>
              {HOME.state.retry}
            </Button>
          )
        }
      />
    );
  }

  return (
    <StatePanel
      kind="empty"
      title={emptyTitle}
      description={emptyDescription}
    />
  );
}
