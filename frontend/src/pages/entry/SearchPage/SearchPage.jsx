import { useSearchParams } from "react-router-dom";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import Button from "../../../components/ui/Button";
import SectionState from "../../../components/home/SectionState";
import useFavoriteIds from "../../../hooks/useFavoriteIds.js";
import useRecentSearches from "../../../hooks/useRecentSearches.js";
import useSessionExpired from "../../../hooks/useSessionExpired.js";
import { HOME, SEARCH } from "../../../utils/labels.js";
import SearchCategoryTabs from "./SearchCategoryTabs";
import SearchSortSelect from "./SearchSortSelect";
import SearchResultCard from "./SearchResultCard";
import ConditionCheckCard from "./ConditionCheckCard";
import RecentSearches from "./RecentSearches";
import useSearchResults from "./useSearchResults.js";
import styles from "./SearchPage.module.css";

const CATEGORIES = HOME.categories.items.map(({ key }) => key);
const SORTS = ["deadline", "registered", "updated"];
const DEFAULT_SORT = "deadline";

const CATEGORY_OPTIONS = [
  { value: SEARCH.all, label: SEARCH.all },
  ...CATEGORIES.map((key) => ({ value: key, label: key })),
];

// "상시"는 "상시 신청", 기간이 있으면 "신청 기간 …", 비어 있으면 표시하지 않음
function toPeriodText(applyPeriod) {
  if (!applyPeriod) return "";
  if (applyPeriod === "상시") return SEARCH.card.periodAlways;
  return `${SEARCH.card.periodPrefix}${applyPeriod}`;
}

const toCardItem = (policy) => ({
  id: policy.policy_id,
  category: policy.category,
  daysLeft: policy.days_left,
  name: policy.name,
  summary: policy.summary,
  org: policy.operating_org,
  period: toPeriodText(policy.apply_period),
});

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

  // 저장 버튼: 로그인했으면 저장·해제, 아니면 카드가 로그인 안내를 보여 준다
  const favorites = useFavoriteIds();
  const handleExpired = useSessionExpired();
  const toggleSave = async (policyId) => {
    try {
      await favorites.toggle(policyId);
    } catch (error) {
      // 로그인이 만료됐으면 로그인 화면으로 보낸다 (로그인하면 이 검색 결과로 돌아온다)
      if (handleExpired(error)) return;
      throw error;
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
              <SearchCategoryTabs
                options={CATEGORY_OPTIONS}
                value={category || SEARCH.all}
                onChange={(value) =>
                  updateParam("category", value === SEARCH.all ? "" : value)
                }
              />
              <SearchSortSelect
                options={SORT_OPTIONS}
                value={sort}
                onChange={(value) => updateParam("sort", value)}
              />
            </div>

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
                  {results.items.map(toCardItem).map((policy) => (
                    <li key={policy.id}>
                      <SearchResultCard
                        policy={policy}
                        query={query}
                        isLoggedIn={favorites.isLoggedIn}
                        isSaved={favorites.isSaved(policy.id)}
                        onToggleSave={toggleSave}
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
    </PageLayout>
  );
}
