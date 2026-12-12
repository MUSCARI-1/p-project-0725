import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../../../components/ui/Button";
import LoginPromptModal from "../../../../components/ui/LoginPromptModal";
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
// isLoggedIn: 로그인했는지 / isSaved: 저장한 정책인지
// onToggleSave(policyId): 저장·해제 요청. 실패하면 오류를 던진다 (카드가 안내 문구를 보여 준다)
// TODO: A 담당 PolicyCard(search)로 교체
export default function SearchResultCard({
  policy,
  query,
  isLoggedIn = false,
  isSaved = false,
  onToggleSave,
}) {
  const { category, daysLeft, name, summary, org, period } = policy;
  // 저장 실패 안내: null | "failed"
  const [notice, setNotice] = useState(null);
  const [isLoginPromptOpen, setIsLoginPromptOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // 실패 안내는 잠깐만 보여 준다
  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleSave = async () => {
    if (!isLoggedIn) {
      setIsLoginPromptOpen(true);
      return;
    }
    if (isSaving) return;
    setNotice(null);
    setIsSaving(true);
    try {
      await onToggleSave?.(policy.id);
    } catch {
      setNotice("failed");
    } finally {
      setIsSaving(false);
    }
  };

  const noticeText =
    notice === "failed"
      ? isSaved
        ? SEARCH.card.unsaveFailed
        : SEARCH.card.saveFailed
      : null;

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
        <button
          type="button"
          className={`${styles.save} ${isSaved ? styles.isSaved : ""}`}
          aria-label={
            isSaved ? SEARCH.card.unsave(name) : SEARCH.card.save(name)
          }
          aria-pressed={isLoggedIn ? isSaved : undefined}
          aria-busy={isSaving || undefined}
          onClick={handleSave}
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
          {noticeText}
        </p>
      </div>
      {/* 닫으면 모달이 저장 버튼으로 포커스를 돌려 준다 */}
      <LoginPromptModal
        isOpen={isLoginPromptOpen}
        onClose={() => setIsLoginPromptOpen(false)}
        reason="save"
      />
    </article>
  );
}
