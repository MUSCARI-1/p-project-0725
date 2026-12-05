import { Link } from "react-router-dom";
import SectionHeader from "../../ui/SectionHeader";
import { HOME } from "../../../utils/labels.js";
import styles from "./DeadlinePolicies.module.css";

// policies: { id, name, org, category, support, dday }[]
// getPolicyTo(policy), moreTo: 이동 연결은 3단계, 지금은 "#"
export default function DeadlinePolicies({
  policies,
  getPolicyTo = () => "#",
  moreTo = "#",
}) {
  const { title, description, more } = HOME.deadline;

  return (
    <section className={styles.root}>
      {/* 웹: 제목 + 설명 / 모바일: 제목 + 더 보기 + 설명 */}
      <div className={styles.webOnly}>
        <SectionHeader title={title} description={description} />
      </div>
      <div className={styles.mobileOnly}>
        <SectionHeader
          title={title}
          description={description}
          moreHref={moreTo}
          moreLabel={more}
        />
      </div>

      <ul className={styles.list}>
        {policies.map((policy) => (
          <li key={policy.id}>
            {/* TODO: A 담당 PolicyCard, DdayBadge, CategoryTag로 교체 */}
            <Link to={getPolicyTo(policy)} className={styles.card}>
              <span className={styles.tag}>{policy.category}</span>
              <span className={styles.dday}>{policy.dday}</span>
              <span className={styles.name}>
                {policy.name}
                <span className={styles.chevron} aria-hidden="true">
                  {" "}
                  ›
                </span>
              </span>
              <span className={styles.metaWeb}>
                {policy.org} · {policy.category}
              </span>
              <span className={styles.metaMobile}>
                {policy.org} · {policy.dday}
              </span>
              <span className={styles.support}>{policy.support}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
