import { useId } from "react";
import styles from "./TextField.module.css";

export default function TextField({
  label,
  helper,
  error,
  size = "lg",
  suffix,
  id,
  className,
  disabled,
  "aria-describedby": ariaDescribedBy,
  ...rest
}) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;

  const isError = Boolean(error);
  const message = isError ? error : helper;
  const describedBy =
    [ariaDescribedBy, message ? messageId : null].filter(Boolean).join(" ") ||
    undefined;

  const rootClassNames = [styles.root, className].filter(Boolean).join(" ");
  const controlClassNames = [
    styles.control,
    styles[size],
    isError ? styles.isError : "",
    disabled ? styles.isDisabled : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClassNames}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <div className={controlClassNames}>
        <input
          {...rest}
          id={inputId}
          className={styles.input}
          disabled={disabled}
          aria-invalid={isError ? "true" : undefined}
          aria-describedby={describedBy}
        />
        {suffix && <span className={styles.suffix}>{suffix}</span>}
      </div>
      {message && (
        <p
          id={messageId}
          className={`${styles.message} ${isError ? styles.isError : ""}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
