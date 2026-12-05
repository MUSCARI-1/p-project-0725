import { Link } from "react-router-dom";
import styles from "./SectionHeader.module.css";

export default function SectionHeader({
  title,
  moreHref,
  moreLabel = "더 보기",
  description,
  hasDivider = false,
  as: Heading = "h2",
}) {
  const rootClassNames = [styles.root, hasDivider ? styles.hasDivider : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClassNames}>
      <div className={styles.top}>
        <Heading className={styles.title}>{title}</Heading>
        {moreHref && (
          <Link to={moreHref} className={styles.more}>
            {moreLabel}
          </Link>
        )}
      </div>
      {description && <p className={styles.description}>{description}</p>}
    </div>
  );
}
