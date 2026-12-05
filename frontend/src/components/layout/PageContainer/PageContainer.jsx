import styles from "./PageContainer.module.css";

export default function PageContainer({
  children,
  narrow = false,
  as: Component = "main",
  className,
  ...rest
}) {
  const classNames = [styles.container, narrow ? styles.narrow : "", className]
    .filter(Boolean)
    .join(" ");

  return (
    <Component {...rest} className={classNames}>
      {children}
    </Component>
  );
}
