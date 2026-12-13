import { Link } from "react-router-dom";
import SectionHeader from "../../ui/SectionHeader";
import SectionState from "../SectionState";
import CategoryTag from "../../policy/CategoryTag";
import { HOME } from "../../../utils/labels.js";
import styles from "./DeadlinePolicies.module.css";

// status: "loading" | "error" | "success"
// policies: { id, name, org, category, support, dday }[]
// getPolicyTo(policy): 정책 카드 이동 주소, moreTo: 모바일 "더 보기" 이동 주소
export default function DeadlinePolicies({
  status,
  policies,
  onRetry,
  getPolicyTo = () => "#",
  moreTo = "#",
}) {
  const { title, description, more, empty } = HOME.deadline;
  const isEmpty = status === "success" && policies.length === 0;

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

      {status !== "success" || isEmpty ? (
        <SectionState
          status={isEmpty ? "empty" : status}
          onRetry={onRetry}
          emptyTitle={empty.title}
          emptyDescription={empty.description}
        />
      ) : (
        <ul className={styles.list}>
          {policies.map((policy) => (
            <li key={policy.id}>
              <Link to={getPolicyTo(policy)} className={styles.card}>
                <CategoryTag
                  category={policy.category}
                  className={styles.tag}
                />
                <span className={styles.dday}>{policy.dday}</span>
                <span className={styles.name}>
                  {policy.name}
                  <span className={styles.chevron} aria-hidden="true">
                    {" "}
                    ›
                  </span>
                </span>
                <span className={styles.metaWeb}>
                  {[policy.org, policy.category].filter(Boolean).join(" · ")}
                </span>
                <span className={styles.metaMobile}>
                  {[policy.org, policy.dday].filter(Boolean).join(" · ")}
                </span>
                {policy.support && (
                  <span className={styles.support}>{policy.support}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
