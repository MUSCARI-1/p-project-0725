import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../../../components/ui/Button";
import { ROUTES } from "../../../../utils/routes.js";
// 홈에서 만든 저장 아이콘(피그마 경로 그대로)을 20px로 줄여서 재사용
import { BookmarkIcon } from "../../../../components/home/LoginPromoCard/icons.jsx";
import { SEARCH } from "../../../../utils/labels.js";
import SearchCategoryTag from "../SearchCategoryTag";
import SearchDdayBadge from "../SearchDdayBadge";
import styles from "./SearchResultCard.module.css";

// 정책 이름에서 검색어와 같은 부분만 강조
function Highlighted({ text, query }) {
  if (!query) return text;
  const parts = text.split(query);
  return parts.map((part, index) => (
    <span key={index}>
      {index > 0 && <mark className={styles.mark}>{query}</mark>}
      {part}
    </span>
  ));
}

const NOTICE_MS = 3000;

// policy: { id, category, daysLeft, name, summary, org, period }
// TODO: A 담당 PolicyCard(search)로 교체
export default function SearchResultCard({ policy, query }) {
  const { category, daysLeft, name, summary, org, period } = policy;
  // 저장 버튼을 누르면 안내 문구를 잠깐 보여 준다
  const [isNoticeVisible, setIsNoticeVisible] = useState(false);
  useEffect(() => {
    if (!isNoticeVisible) return undefined;
    const timer = setTimeout(() => setIsNoticeVisible(false), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [isNoticeVisible]);

  const meta = [org, period].filter(Boolean).join(" · ");

  return (
    <article className={styles.card}>
      <div className={styles.info}>
        <div className={styles.tags}>
          <SearchCategoryTag category={category} />
          <SearchDdayBadge daysLeft={daysLeft} />
        </div>
        <h3 className={styles.name}>
          <Highlighted text={name} query={query} />
        </h3>
        {summary && <p className={styles.summary}>{summary}</p>}
        {/* 운영 기관이나 기간이 비어 있으면 그 부분만 뺀다 */}
        {meta && <p className={styles.meta}>{meta}</p>}
      </div>

      <div className={styles.actions}>
        {/* TODO: 로그인 기능 붙이면 PUT /api/me/favorites/:policyId 연결 (비로그인은 로그인 유도 팝업) */}
        <button
          type="button"
          className={styles.save}
          aria-label={SEARCH.card.save(name)}
          onClick={() => setIsNoticeVisible(true)}
        >
          <BookmarkIcon className={styles.saveIcon} />
        </button>
        <Button
          as={Link}
          to={ROUTES.policy(policy.id)}
          variant="secondary"
          size="md"
        >
          {SEARCH.card.detail}
        </Button>
        {/* 화면 읽기 프로그램이 읽도록 항상 그려 두고, 안의 글자만 바꾼다 */}
        <p className={styles.notice} role="status" aria-live="polite">
          {isNoticeVisible ? SEARCH.card.saveNotice : ""}
        </p>
      </div>
    </article>
  );
}
