import { useId } from "react";
import { INCOME_HELPER } from "../../../utils/labels.js";
import styles from "./IncomeInput.module.css";

// 소득 입력: [월|연] 토글 + 금액(만 원) + [모름]
// value: { mode: "month" | "year" | "unknown", amount: "250" }
// 보낼 값은 utils/income.js의 toIncomePayload(value)로 만든다
export default function IncomeInput({
  label = "소득",
  value = { mode: "month", amount: "" },
  onChange,
  showHelper = true,
  className,
}) {
  const id = useId();
  const helperId = `${id}-helper`;
  const isUnknown = value.mode === "unknown";
  const helper = INCOME_HELPER[value.mode];

  const setMode = (mode) => onChange?.({ ...value, mode });
  const setAmount = (amount) =>
    onChange?.({ ...value, amount: amount.replace(/[^0-9]/g, "") });

  // 모름을 다시 누르면 월로 돌아간다
  const toggleUnknown = () => setMode(isUnknown ? "month" : "unknown");

  return (
    <fieldset className={[styles.root, className].filter(Boolean).join(" ")}>
      {label && <legend className={styles.legend}>{label}</legend>}
      <div className={styles.row}>
        <div
          className={`${styles.period} ${isUnknown ? styles.isOff : ""}`}
          role="group"
          aria-label="소득 기간"
        >
          {[
            { mode: "month", text: "월" },
            { mode: "year", text: "연" },
          ].map(({ mode, text }) => (
            <button
              key={mode}
              type="button"
              className={`${styles.periodButton} ${value.mode === mode ? styles.isSelected : ""}`}
              aria-pressed={value.mode === mode}
              onClick={() => setMode(mode)}
            >
              {text}
            </button>
          ))}
        </div>

        <div className={`${styles.amount} ${isUnknown ? styles.isOff : ""}`}>
          <input
            id={`${id}-amount`}
            className={styles.input}
            inputMode="numeric"
            placeholder="예: 250"
            aria-label={value.mode === "year" ? "연소득 (만 원)" : "월소득 (만 원)"}
            aria-describedby={helper ? helperId : undefined}
            value={isUnknown ? "" : value.amount}
            disabled={isUnknown}
            onChange={(event) => setAmount(event.target.value)}
          />
          <span className={styles.unit} aria-hidden="true">
            만 원
          </span>
        </div>

        <button
          type="button"
          className={`${styles.unknown} ${isUnknown ? styles.isSelected : ""}`}
          aria-pressed={isUnknown}
          onClick={toggleUnknown}
        >
          모름
        </button>
      </div>
      {showHelper && helper && (
        <p id={helperId} className={styles.helper}>
          {helper}
        </p>
      )}
    </fieldset>
  );
}
