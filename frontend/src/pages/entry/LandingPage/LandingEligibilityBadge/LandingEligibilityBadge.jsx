import { LANDING } from "../../../../utils/labels.js";
import styles from "./LandingEligibilityBadge.module.css";

// status: "eligible" | "check" | "ineligible"
// TODO: A 담당 EligibilityBadge로 교체
export default function LandingEligibilityBadge({ status }) {
  return (
    <span className={`${styles.badge} ${styles[status]}`}>
      {LANDING.eligibility[status]}
    </span>
  );
}
