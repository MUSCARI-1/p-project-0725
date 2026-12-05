import { Link } from "react-router-dom";
import Button from "../../../../components/ui/Button";
import { SEARCH } from "../../../../utils/labels.js";
import { ROUTES } from "../../../../utils/routes.js";
import styles from "./ConditionCheckCard.module.css";

export default function ConditionCheckCard() {
  const { title, description, button } = SEARCH.check;

  return (
    <section className={styles.card}>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.description}>{description}</p>
      <Button as={Link} to={ROUTES.find} size="lg" className={styles.button}>
        {button}
      </Button>
    </section>
  );
}
