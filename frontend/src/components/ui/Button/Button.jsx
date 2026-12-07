import { Loader2 } from "lucide-react";
import styles from "./Button.module.css";

export default function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  as: Component = "button",
  className,
  children,
  disabled,
  onClick,
  ...rest
}) {
  const isNativeButton = Component === "button";
  const isBlocked = Boolean(disabled) || isLoading;

  const classNames = [
    styles.button,
    styles[variant],
    styles[size],
    isLoading ? styles.isLoading : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const handleClick = (event) => {
    if (isBlocked) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  const stateProps = isNativeButton
    ? { type: "button", disabled: isBlocked }
    : {
        "aria-disabled": isBlocked ? "true" : undefined,
        tabIndex: isBlocked ? -1 : undefined,
      };

  return (
    <Component
      {...stateProps}
      {...rest}
      className={classNames}
      aria-busy={isLoading ? "true" : undefined}
      onClick={handleClick}
    >
      {isLoading && <Loader2 className={styles.spinner} aria-hidden="true" />}
      {children}
    </Component>
  );
}
