import { useId } from "react";
import { Check } from "lucide-react";
import styles from "./Checkbox.module.css";

export default function Checkbox({
  checked,
  onChange,
  label,
  disabled,
  id,
  className,
  ...rest
}) {
  const autoId = useId();
  const inputId = id ?? autoId;

  const rootClassNames = [
    styles.root,
    disabled ? styles.isDisabled : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <label className={rootClassNames}>
      <span className={styles.box}>
        <input
          {...rest}
          type="checkbox"
          id={inputId}
          className={styles.input}
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange?.(event.target.checked)}
        />
        <Check className={styles.icon} aria-hidden="true" />
      </span>
      {label && <span className={styles.text}>{label}</span>}
    </label>
  );
}
