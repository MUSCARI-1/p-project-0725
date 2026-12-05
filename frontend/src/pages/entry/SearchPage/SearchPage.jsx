import { useSearchParams } from "react-router-dom";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import Button from "../../../components/ui/Button";
import SectionState from "../../../components/home/SectionState";
import { SAMPLE_RECENT_SEARCHES } from "../../../mocks/searchSample.js";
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

// 2단계: 주소의 q, category, sort로 API를 불러 화면에 그린다.
// 칩·정렬을 눌러 주소를 바꾸는 일과 이동은 3단계에서 연결한다.
export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get("q") ?? "").trim();
  const categoryParam = searchParams.get("category");
  const category = CATEGORIES.includes(categoryParam) ? categoryParam : "";
  const sortParam = searchParams.get("sort");
  const sort = SORTS.includes(sortParam) ? sortParam : DEFAULT_SORT;

  const results = useSearchResults({ q: query, category, sort });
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
              />
              <SearchSortSelect selectedLabel={SEARCH.sort[sort]} />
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
                      <SearchResultCard policy={policy} query={query} />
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
            {/* TODO: 3단계에서 저장된 최근 검색어로 교체 (지금은 고정값) */}
            <RecentSearches terms={SAMPLE_RECENT_SEARCHES} />
          </aside>
        </div>
      </PageContainer>
    </PageLayout>
  );
}
