import { useId } from "react";
import styles from "./TextField.module.css";

export default function TextField({
  label,
  helper,
  error,
  size = "lg",
  multiline = false,
  rows = 3,
  hideLabel = false,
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

  const Field = multiline ? "textarea" : "input";

  const isError = Boolean(error);
  const message = isError ? error : helper;
  const describedBy =
    [ariaDescribedBy, message ? messageId : null].filter(Boolean).join(" ") ||
    undefined;

  const rootClassNames = [styles.root, className].filter(Boolean).join(" ");
  const controlClassNames = [
    styles.control,
    multiline ? styles.isMultiline : styles[size],
    isError ? styles.isError : "",
    disabled ? styles.isDisabled : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClassNames}>
      <label
        htmlFor={inputId}
        className={hideLabel ? styles.srOnly : styles.label}
      >
        {label}
      </label>
      <div className={controlClassNames}>
        <Field
          {...rest}
          {...(multiline ? { rows } : {})}
          id={inputId}
          className={multiline ? `${styles.input} ${styles.textarea}` : styles.input}
          disabled={disabled}
          aria-invalid={isError ? "true" : undefined}
          aria-describedby={describedBy}
        />
        {suffix &&<span className={styles.suffix}>{suffix}</span>}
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
