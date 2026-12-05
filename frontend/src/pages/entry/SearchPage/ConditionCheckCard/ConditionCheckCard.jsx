import Button from "../../../../components/ui/Button";
import { SEARCH } from "../../../../utils/labels.js";
import styles from "./ConditionCheckCard.module.css";

export default function ConditionCheckCard() {
  const { title, description, button } = SEARCH.check;

  return (
    <section className={styles.card}>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.description}>{description}</p>
      {/* 이동은 3단계에서 연결한다 (지금은 모양만) */}
      <Button size="lg" className={styles.button}>
        {button}
      </Button>
    </section>
  );
}
