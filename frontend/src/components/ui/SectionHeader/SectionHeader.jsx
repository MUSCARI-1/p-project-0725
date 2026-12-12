import { Link } from "react-router-dom";
import styles from "./SectionHeader.module.css";

export default function SectionHeader({
  title,
  moreHref,
  moreLabel = "더 보기",
  description,
  hasDivider = false,
  as: Heading = "h2",
  // 제목 오른쪽의 보조 문구(추천 기준, 건수 등). moreHref 링크와는 따로다
  aside,
}) {
  const rootClassNames = [styles.root, hasDivider ? styles.hasDivider : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClassNames}>
      <div className={`${styles.top} ${aside ? styles.hasAside : ""}`}>
        <Heading className={styles.title}>{title}</Heading>
        {aside && <span className={styles.aside}>{aside}</span>}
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
