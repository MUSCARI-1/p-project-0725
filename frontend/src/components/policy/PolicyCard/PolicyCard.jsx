import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import Button from "../../ui/Button";
import EligibilityBadge from "../EligibilityBadge";
import DdayBadge from "../DdayBadge";
import CategoryTag from "../CategoryTag";
import NewBadge from "../NewBadge";
import ReasonItem from "../ReasonItem";
import SaveButton from "../SaveButton";
import { getDday } from "../../../utils/dday.js";
import styles from "./PolicyCard.module.css";

// 정책 카드
// variant
//  - result : 추천 결과 (판정 배지 + 근거 3줄 + 저장 + 상세 보기)
//  - search : 검색 결과 (분야 + 요약 + 저장 + 상세 보기)
//  - saved  : 저장한 정책 (마감 + 저장됨 + 상세 보기)
//  - compact: 홈 목록·모바일 목록 (제목 한 줄 + 보조 줄)
// onToggleSave(policy): 넘기면 저장 버튼을 보여 준다 (compact 제외)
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
  const href =
    detailHref ?? `/policies/${encodeURIComponent(policy.policy_id)}`;
  const Heading = `h${headingLevel}`;
  const tone = variant === "result" ? policy.eligibility : undefined;

  const hasSave = Boolean(onToggleSave) && variant !== "compact";
  const classNames = [
    styles.card,
    styles[variant],
    tone && styles[tone],
    hasSave && styles.hasSave,
    className,
  ]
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
              : getDday(policy.days_left).label,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </article>
    );
  }

  // 칸이 모자라면 충족한 조건보다 확인 필요·미충족을 먼저 남긴다 (보여 줄 때는 원래 순서)
  const allReasons = policy.reasons ?? [];
  const keep = new Set(
    allReasons
      .map((reason, index) => ({ reason, index }))
      .sort((a, b) => (a.reason.result === "met") - (b.reason.result === "met"))
      .slice(0, maxReasons)
      .map(({ index }) => index),
  );
  const reasons = allReasons.filter((_, index) => keep.has(index));

  return (
    <article className={classNames}>
      <div className={styles.info}>
        <div className={styles.tags}>
          {variant === "result" && (
            <EligibilityBadge value={policy.eligibility} />
          )}
          {variant === "search" && <CategoryTag category={policy.category} />}
          {variant === "result" && (
            <CategoryTag
              category={policy.category}
              className={styles.mobileOnly}
            />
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
              {getDday(policy.days_left).label}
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
              text={reasonText(reason)}
            />
          ))}
        </ul>
      )}

      <div className={styles.actions}>
        {hasSave && (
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

// "나이 · 만 26세, 대상 19세~39세" 처럼 어떤 조건인지 앞에 붙인다
function reasonText({ condition, detail }) {
  if (!detail) return condition;
  if (!condition || detail.startsWith(condition)) return detail;
  return `${condition} · ${detail}`;
}
