import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import Button from "../../ui/Button";
import EligibilityBadge from "../EligibilityBadge";
import DdayBadge from "../DdayBadge";
import CategoryTag from "../CategoryTag";
import NewBadge from "../NewBadge";
import ReasonItem from "../ReasonItem";
import SaveButton from "../SaveButton";
import { formatDday } from "../../../utils/format.js";
import styles from "./PolicyCard.module.css";

// 정책 카드
// variant
//  - result : 추천 결과 (판정 배지 + 근거 3줄 + 상세 보기)
//  - search : 검색 결과 (분야 + 요약 + 저장 + 상세 보기)
//  - saved  : 저장한 정책 (마감 + 저장됨 + 상세 보기)
//  - compact: 홈 목록·모바일 목록 (제목 한 줄 + 보조 줄)
// policy: 백엔드 응답 그대로 (policy_id, name, category, summary, operating_org,
//         eligibility, reasons, apply_period, days_left ...)
export default function PolicyCard({
  policy,
  variant = "result",
  highlight,
  isNew = false,
  isSaved = false,
  onToggleSave,
  detailHref,
  headingLevel = 3,
  maxReasons = 3,
  children,
  className,
}) {
  const href = detailHref ?? `/policies/${encodeURIComponent(policy.policy_id)}`;
  const Heading = `h${headingLevel}`;
  const tone = variant === "result" ? policy.eligibility : undefined;

  const classNames = [styles.card, styles[variant], tone && styles[tone], className]
    .filter(Boolean)
    .join(" ");

  const title = (
    <Heading className={styles.title}>
      <Link to={href} className={styles.titleLink}>
        <Highlighted text={policy.name} query={highlight} />
        <ChevronRight className={styles.chevron} aria-hidden="true" />
      </Link>
    </Heading>
  );

  if (variant === "compact") {
    return (
      <article className={classNames}>
        <div className={styles.tags}>
          {isNew && <NewBadge />}
          <CategoryTag category={policy.category} />
        </div>
        {title}
        <p className={styles.meta}>
          {[
            policy.operating_org,
            isNew && policy.apply_period
              ? `신청 기간 ${policy.apply_period}`
              : formatDday(policy.days_left).label,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </article>
    );
  }

  const reasons = (policy.reasons ?? []).slice(0, maxReasons);

  return (
    <article className={classNames}>
      <div className={styles.info}>
        <div className={styles.tags}>
          {variant === "result" && <EligibilityBadge value={policy.eligibility} />}
          {variant === "search" && <CategoryTag category={policy.category} />}
          {variant === "result" && (
            <CategoryTag category={policy.category} className={styles.mobileOnly} />
          )}
          <DdayBadge
            daysLeft={policy.days_left}
            className={variant === "result" ? styles.webOnly : undefined}
          />
        </div>
        {title}
        {variant === "search" && policy.summary && (
          <p className={styles.summary}>{policy.summary}</p>
        )}
        {variant === "result" ? (
          <p className={styles.meta}>
            <span className={styles.mobileOnly}>
              {formatDday(policy.days_left).label}
              {policy.operating_org && " · "}
            </span>
            {policy.operating_org}
            {policy.category && (
              <span className={styles.webOnly}>
                {policy.operating_org && " · "}
                {policy.category}
              </span>
            )}
          </p>
        ) : (
          <p className={styles.meta}>{metaText(policy, variant)}</p>
        )}
      </div>

      {variant === "result" && reasons.length > 0 && (
        <ul className={styles.reasons} aria-label="판단 근거">
          {reasons.map((reason, index) => (
            <ReasonItem
              key={`${reason.condition}-${index}`}
              result={reason.result}
              text={reason.detail || reason.condition}
            />
          ))}
        </ul>
      )}

      <div className={styles.actions}>
        {variant !== "result" && onToggleSave && (
          <SaveButton
            isSaved={isSaved}
            onToggle={() => onToggleSave(policy)}
            policyName={policy.name}
          />
        )}
        <Button
          as={Link}
          to={href}
          variant="secondary"
          size={variant === "result" ? "lg" : "md"}
          className={styles.detailButton}
          tabIndex={-1}
          aria-hidden="true"
        >
          상세 보기
        </Button>
      </div>

      {children && <div className={styles.extra}>{children}</div>}
    </article>
  );
}

function metaText(policy, variant) {
  const parts = [policy.operating_org];
  if (variant === "saved") {
    parts.push(policy.category);
  }
  if ((variant === "search" || variant === "saved") && policy.apply_period) {
    parts.push(`신청 기간 ${policy.apply_period}`);
  }
  return parts.filter(Boolean).join(" · ");
}

// 검색어와 같은 부분을 초록 글자로
function Highlighted({ text, query }) {
  const keyword = query?.trim();
  if (!keyword) return text;

  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return parts.map((part, index) =>
    part.toLowerCase() === keyword.toLowerCase() ? (
      <mark key={index} className={styles.mark}>
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
