import { useId } from "react";
import styles from "./Toggle.module.css";

export default function Toggle({
  checked = false,
  onChange,
  label,
  disabled,
  id,
  className,
  ...rest
}) {
  const autoId = useId();
  const buttonId = id ?? autoId;
  const labelId = `${buttonId}-label`;

  const classNames = [
    styles.toggle,
    label ? styles.hasLabel : "",
    checked ? styles.isOn : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      {...rest}
      type="button"
      role="switch"
      id={buttonId}
      className={classNames}
      aria-checked={checked}
      aria-labelledby={label ? labelId : undefined}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
    >
      {label && (
        <span id={labelId} className={styles.text}>
          {label}
        </span>
      )}
      <span className={styles.rail} aria-hidden="true">
        <span className={styles.knob} />
      </span>
    </button>
  );
}
