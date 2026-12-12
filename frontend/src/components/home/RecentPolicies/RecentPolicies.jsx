import { Link } from "react-router-dom";
import SectionHeader from "../../ui/SectionHeader";
import SectionState from "../SectionState";
import { HOME } from "../../../utils/labels.js";
import styles from "./RecentPolicies.module.css";

// status: "loading" | "error" | "success"
// policies: { id, name, category, period }[]
// getPolicyTo(policy): 정책 이동 주소, moreTo: "전체 보기" 이동 주소 (없으면 링크를 두지 않는다)
// 로그인 후 "나에게 맞는 새 정책"도 같은 목록이라 아래 값만 바꿔 쓴다
//   title: 섹션 제목 / aside: 제목 오른쪽 문구 / emptyText: 0건일 때 상자 대신 보여 줄 한 줄
export default function RecentPolicies({
  status,
  policies,
  onRetry,
  getPolicyTo = () => "#",
  moreTo,
  title = HOME.recent.title,
  aside,
  emptyText,
}) {
  const { more, newBadge, empty } = HOME.recent;
  const isEmpty = status === "success" && policies.length === 0;

  return (
    <section className={styles.root}>
      {/* 웹: 제목 아래 굵은 선 / 모바일: 선 없음 */}
      <div className={styles.webOnly}>
        <SectionHeader
          title={title}
          aside={aside}
          moreHref={moreTo}
          moreLabel={more}
          hasDivider
        />
      </div>
      <div className={styles.mobileOnly}>
        <SectionHeader
          title={title}
          aside={aside}
          moreHref={moreTo}
          moreLabel={more}
        />
      </div>

      {isEmpty && emptyText ? (
        <p className={styles.emptyText}>{emptyText}</p>
      ) : status !== "success" || isEmpty ? (
        <SectionState
          status={isEmpty ? "empty" : status}
          onRetry={onRetry}
          emptyTitle={empty.title}
          emptyDescription={empty.description}
        />
      ) : (
        <ul className={styles.list}>
          {policies.map((policy) => (
            <li key={policy.id} className={styles.item}>
              {/* TODO: A 담당 PolicyCard(compact), CategoryTag, NewBadge로 교체 */}
              <Link to={getPolicyTo(policy)} className={styles.row}>
                <span className={styles.tags}>
                  <span className={styles.newTag}>{newBadge}</span>
                  {policy.category && (
                    <span className={styles.tag}>{policy.category}</span>
                  )}
                </span>
                <span className={styles.name}>
                  {policy.name}
                  <span className={styles.chevron} aria-hidden="true">
                    {" "}
                    ›
                  </span>
                </span>
                <span className={styles.meta}>
                  <span className={styles.category}>{policy.category}</span>
                  <span className={styles.period}>{policy.period}</span>
                  <span className={styles.newText}>{newBadge}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
