import { CircleAlert, FileQuestion, SearchX } from "lucide-react";
import { STATE_PANEL } from "../../../utils/labels.js";
import styles from "./StatePanel.module.css";

const KINDS = {
  error: { Icon: CircleAlert, tone: "warning", role: "alert" },
  empty: { Icon: SearchX, tone: "brand", role: "status" },
  notFound: { Icon: FileQuestion, tone: "warning", role: undefined },
};

export default function StatePanel({
  kind,
  title,
  description,
  actions,
  size = "md",
}) {
  const { Icon, tone, role } = KINDS[kind];
  const defaults = STATE_PANEL[kind];
  const Heading = size === "lg" ? "h1" : "h2";

  const classNames = [styles.root, styles[size], styles[tone]].join(" ");

  return (
    <div className={classNames} role={role}>
      <span className={styles.icon}>
        <Icon aria-hidden="true" />
      </span>
      <Heading className={styles.title}>{title ?? defaults.title}</Heading>
      <p className={styles.description}>
        {description ?? defaults.description}
      </p>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}
