import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import {
  SAMPLE_QUERY,
  SAMPLE_RESULT_COUNT,
  SAMPLE_RESULTS,
  SAMPLE_RECENT_SEARCHES,
} from "../../../mocks/searchSample.js";
import { HOME, SEARCH } from "../../../utils/labels.js";
import SearchCategoryTabs from "./SearchCategoryTabs";
import SearchSortSelect from "./SearchSortSelect";
import SearchResultCard from "./SearchResultCard";
import ConditionCheckCard from "./ConditionCheckCard";
import RecentSearches from "./RecentSearches";
import styles from "./SearchPage.module.css";

const CATEGORY_OPTIONS = [
  { value: SEARCH.all, label: SEARCH.all },
  ...HOME.categories.items.map(({ key }) => ({ value: key, label: key })),
];

// 1단계: 화면만. 데이터는 mocks/searchSample.js의 고정값이고, 이동·API 연결은 아직 없다.
export default function SearchPage() {
  return (
    <PageLayout>
      <PageContainer className={styles.page}>
        <header className={styles.header}>
          <h1 className={styles.title}>
            {SEARCH.titleLead(SAMPLE_QUERY)}{" "}
            <span className={styles.count}>
              {SEARCH.count(SAMPLE_RESULT_COUNT)}
            </span>
          </h1>
          <p className={styles.description}>{SEARCH.description}</p>
        </header>

        <div className={styles.body}>
          <div className={styles.main}>
            <div className={styles.filters}>
              <SearchCategoryTabs options={CATEGORY_OPTIONS} value={SEARCH.all} />
              <SearchSortSelect selectedLabel={SEARCH.sort.deadline} />
            </div>
            <ul className={styles.list}>
              {SAMPLE_RESULTS.map((policy) => (
                <li key={policy.id}>
                  <SearchResultCard policy={policy} query={SAMPLE_QUERY} />
                </li>
              ))}
            </ul>
          </div>

          <aside className={styles.side}>
            <ConditionCheckCard />
            <RecentSearches terms={SAMPLE_RECENT_SEARCHES} />
          </aside>
        </div>
      </PageContainer>
    </PageLayout>
  );
}
