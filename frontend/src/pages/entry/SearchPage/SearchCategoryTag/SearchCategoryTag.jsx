import styles from "./SearchCategoryTag.module.css";

// TODO: A 담당 CategoryTag로 교체
export default function SearchCategoryTag({ category }) {
  return <span className={styles.tag}>{category}</span>;
}
