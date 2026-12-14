import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import Button from "../../../components/ui/Button";
import LoginPromptModal from "../../../components/ui/LoginPromptModal";
import SortSelect from "../../../components/ui/SortSelect";
import Tabs from "../../../components/ui/Tabs";
import PolicyCard from "../../../components/policy/PolicyCard";
import SectionState from "../../../components/home/SectionState";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import useFavoriteIds from "../../../hooks/useFavoriteIds.js";
import useRecentSearches from "../../../hooks/useRecentSearches.js";
import useSessionExpired from "../../../hooks/useSessionExpired.js";
import { HOME, SEARCH } from "../../../utils/labels.js";
import ConditionCheckCard from "./ConditionCheckCard";
import RecentSearches from "./RecentSearches";
import useSearchResults from "./useSearchResults.js";
import styles from "./SearchPage.module.css";

const CATEGORIES = HOME.categories.items.map(({ key }) => key);
const SORTS = ["deadline", "registered", "updated"];
const DEFAULT_SORT = "deadline";
// 저장 실패 안내가 보이는 시간 (추천 결과 화면과 같게)
const NOTICE_MS = 4000;

const CATEGORY_OPTIONS = [
  { value: SEARCH.all, label: SEARCH.all },
  ...CATEGORIES.map((key) => ({ value: key, label: key })),
];

function toTitleLead(query, category) {
  if (query) return SEARCH.titleLead(query);
  if (category) return SEARCH.titleCategory(category);
  return SEARCH.titleAll;
}

const SORT_OPTIONS = SORTS.map((key) => ({
  value: key,
  label: SEARCH.sort[key],
}));

// 주소의 q, category, sort로 API를 불러 화면에 그린다.
// 칩·정렬은 주소를 바꾸고(뒤로가기 가능), 목록은 조건이 바뀌면 처음부터 다시 받는다.
export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const recent = useRecentSearches();
  const query = (searchParams.get("q") ?? "").trim();
  const categoryParam = searchParams.get("category");
  const category = CATEGORIES.includes(categoryParam) ? categoryParam : "";
  const sortParam = searchParams.get("sort");
  const sort = SORTS.includes(sortParam) ? sortParam : DEFAULT_SORT;

  // 다른 조건(q 등)은 그대로 두고 하나만 바꾼다
  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const results = useSearchResults({ q: query, category, sort });

  // 관심 정책 저장: 로그인했으면 바로 저장·해제, 아니면 로그인 안내 팝업 (추천 결과 화면과 같은 방식)
  const { isAuthLoading } = useAuth();
  const favorites = useFavoriteIds();
  const handleExpired = useSessionExpired();
  const [isLoginPromptOpen, setIsLoginPromptOpen] = useState(false);
  const [saveNotice, setSaveNotice] = useState("");

  useEffect(() => {
    if (!saveNotice) return undefined;
    const timer = setTimeout(() => setSaveNotice(""), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [saveNotice]);

  const toggleSave = async (policy) => {
    // 로그인 확인 중에는 눌러도 로그인 팝업이 잘못 뜨지 않게 무시한다
    if (isAuthLoading) return;
    if (!favorites.isLoggedIn) {
      setIsLoginPromptOpen(true);
      return;
    }
    const wasSaved = favorites.isSaved(policy.policy_id);
    setSaveNotice("");
    try {
      await favorites.toggle(policy.policy_id);
    } catch (error) {
      // 로그인이 만료됐으면 로그인 화면으로 보낸다 (로그인하면 이 검색 결과로 돌아온다)
      if (handleExpired(error)) return;
      const toMessage = wasSaved
        ? SEARCH.card.unsaveFailed
        : SEARCH.card.saveFailed;
      setSaveNotice(toMessage(policy.name));
    }
  };

  const isSuccess = results.status === "success";
  const isEmpty = isSuccess && results.items.length === 0;

  return (
    <PageLayout>
      <PageContainer className={styles.page}>
        <header className={styles.header}>
          <h1 className={styles.title}>
            {toTitleLead(query, category)}
            {/* 건수는 받아 온 뒤에만 보여 줌 (로딩·오류 때는 제목만 남김) */}
            {isSuccess && (
              <>
                {" "}
                <span className={styles.count}>
                  {SEARCH.count(results.total.toLocaleString("ko-KR"))}
                </span>
              </>
            )}
          </h1>
          {query && <p className={styles.description}>{SEARCH.description}</p>}
        </header>

        <div className={styles.body}>
          <div className={styles.main}>
            <div className={styles.filters}>
              <Tabs
                items={CATEGORY_OPTIONS}
                label={SEARCH.categoryGroup}
                value={category || SEARCH.all}
                onChange={(value) => {
                  // 선택된 탭을 다시 눌렀을 때 같은 주소가 방문 기록에 또 쌓이지 않게 한다
                  if (value === (category || SEARCH.all)) return;
                  updateParam("category", value === SEARCH.all ? "" : value);
                }}
              />
              <SortSelect
                label={SEARCH.sort.label}
                options={SORT_OPTIONS}
                value={sort}
                onChange={(value) => updateParam("sort", value)}
                className={styles.sort}
              />
            </div>

            {saveNotice && (
              <p className={styles.saveNotice} role="alert">
                {saveNotice}
              </p>
            )}

            {!isSuccess || isEmpty ? (
              <SectionState
                status={isEmpty ? "empty" : results.status}
                onRetry={results.reload}
                emptyTitle={SEARCH.state.emptyTitle}
                emptyDescription={SEARCH.state.emptyDescription}
              />
            ) : (
              <>
                <ul className={styles.list}>
                  {results.items.map((policy) => (
                    <li key={policy.policy_id}>
                      <PolicyCard
                        policy={policy}
                        variant="search"
                        highlight={query}
                        isSaved={favorites.isSaved(policy.policy_id)}
                        onToggleSave={toggleSave}
                        className={styles.card}
                      />
                    </li>
                  ))}
                </ul>

                {results.hasMoreError && (
                  <p className={styles.moreError} role="alert">
                    {SEARCH.state.moreError}
                  </p>
                )}
                {results.hasMore && (
                  <div className={styles.more}>
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={results.loadMore}
                      disabled={results.isLoadingMore}
                    >
                      {results.hasMoreError
                        ? SEARCH.state.moreRetry
                        : results.isLoadingMore
                          ? HOME.state.loading
                          : SEARCH.state.more}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>

          <aside className={styles.side}>
            <ConditionCheckCard />
            <RecentSearches
              terms={recent.terms}
              onSelect={recent.add}
              onRemove={recent.remove}
            />
          </aside>
        </div>
      </PageContainer>

      {/* 닫으면 모달이 저장 버튼으로 포커스를 돌려 준다 */}
      <LoginPromptModal
        isOpen={isLoginPromptOpen}
        onClose={() => setIsLoginPromptOpen(false)}
        reason="save"
      />
    </PageLayout>
  );
}
