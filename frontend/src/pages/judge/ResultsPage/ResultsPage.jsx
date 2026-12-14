import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import Button from "../../../components/ui/Button";
import LoginPromptModal from "../../../components/ui/LoginPromptModal";
import StatePanel from "../../../components/ui/StatePanel";
import Tabs from "../../../components/ui/Tabs";
import SortSelect from "../../../components/ui/SortSelect";
import ConditionChips from "../../../components/policy/ConditionChips";
import JudgeProgress from "../../../components/policy/JudgeProgress";
import PolicyCard from "../../../components/policy/PolicyCard";
import SkeletonCard from "../../../components/policy/SkeletonCard";
import { recommend } from "../../../api";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import { useJudge } from "../../../contexts/JudgeContext";
import useFavoriteIds from "../../../hooks/useFavoriteIds.js";
import useSessionExpired from "../../../hooks/useSessionExpired.js";
import { formatIncome, toIncomePayload } from "../../../utils/income";
import {
  CATEGORIES,
  EDUCATION_SHORT,
  ELIGIBILITY,
  JOB_STATUS,
  MARITAL_STATUS,
} from "../../../utils/labels";
import styles from "./ResultsPage.module.css";

const PAGE_SIZE = 20; // 한 페이지에 보여 줄 정책 수 (백엔드 MAX_PAGE_SIZE 30 이하)

const SORT_OPTIONS = [
  { value: "recommended", label: "추천순" },
  { value: "deadline", label: "마감 임박순" },
];

// 백엔드에 보내는 값만 고른다 (화면 복원용 키는 빼고)
function requestBody(conditions, page) {
  const { income_input: _income, request_key: _key, ...body } = conditions;
  return { ...body, page, size: PAGE_SIZE };
}

// 마감일 없는(상시) 정책은 뒤로, 이미 마감된 정책도 뒤로
function deadlineOrder(daysLeft) {
  if (daysLeft === null || daysLeft === undefined) return 10_000;
  if (daysLeft < 0) return 20_000;
  return daysLeft;
}

function conditionItems(conditions) {
  if (!conditions) return [];
  const regionName = conditions.region_name?.replace(
    /(특별시|광역시|특별자치시|특별자치도|도)\s/,
    " ",
  );
  const items = [
    { key: "age", label: `${conditions.age}세` },
    regionName && { key: "region", label: regionName },
    conditions.job_status && {
      key: "job",
      label: JOB_STATUS[conditions.job_status],
    },
    {
      key: "income",
      label: formatIncome(
        conditions.income_input ?? { mode: "unknown", amount: "" },
      ),
    },
    conditions.education && {
      key: "education",
      label: EDUCATION_SHORT[conditions.education],
    },
    conditions.marital_status && {
      key: "marital",
      label: MARITAL_STATUS[conditions.marital_status],
    },
  ];
  return items.filter(Boolean);
}

// 소득을 '모름'으로 보냈고, 소득 때문에 확인 필요가 된 정책이면 그 자리에서 다시 판정할 수 있다
function canRetryWithIncome(policy, conditions) {
  return (
    policy.eligibility === "check_needed" &&
    conditions?.annual_income == null &&
    (policy.reasons ?? []).some(
      (r) => r.condition === "소득" && r.result === "unknown",
    )
  );
}

// 거르기·정렬·스크롤 위치를 이 탭에 남겨서, 정책을 보고 돌아와도 그대로 보이게 한다.
// 조건을 새로 입력하면(request_key가 바뀌면) 처음 상태로 돌아간다.
const VIEW_KEY = "1934.results.view";

function readView(requestKey) {
  try {
    const view = JSON.parse(sessionStorage.getItem(VIEW_KEY));
    return view && requestKey && view.requestKey === requestKey ? view : null;
  } catch {
    return null;
  }
}

function writeView(view) {
  try {
    sessionStorage.setItem(VIEW_KEY, JSON.stringify(view));
  } catch {
    // 저장이 막혀 있으면 돌아왔을 때 처음 상태로 보인다
  }
}

export default function ResultsPage() {
  const navigate = useNavigate();
  const id = useId();
  const { conditions, results, meta, setConditions, setResults } = useJudge();

  const [status, setStatus] = useState("idle"); // idle | loading | error
  const [error, setError] = useState("");
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [savedView] = useState(() => readView(conditions?.request_key));
  const [tab, setTab] = useState(savedView?.tab ?? "all");
  const [categories, setCategories] = useState(savedView?.categories ?? []);
  const [sort, setSort] = useState(savedView?.sort ?? "recommended");
  const scrollRef = useRef(savedView?.scrollY ?? 0);
  const restoredRef = useRef(false);
  const [changedIds, setChangedIds] = useState(new Set());

  // 관심 정책 저장: 로그인했으면 바로 저장·해제, 아니면 로그인 안내 팝업
  const { isAuthLoading } = useAuth();
  const favorites = useFavoriteIds();
  const handleExpired = useSessionExpired();
  const [isLoginPromptOpen, setIsLoginPromptOpen] = useState(false);
  const [saveNotice, setSaveNotice] = useState("");

  useEffect(() => {
    if (!saveNotice) return undefined;
    const timer = setTimeout(() => setSaveNotice(""), 4000);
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
      // 로그인이 만료됐으면 로그인 화면으로 보낸다 (로그인하면 이 결과 화면으로 돌아온다)
      if (handleExpired(error)) return;
      setSaveNotice(
        wasSaved
          ? `"${policy.name}" 저장을 해제하지 못했어요. 다시 시도해 주세요.`
          : `"${policy.name}"을(를) 저장하지 못했어요. 다시 시도해 주세요.`,
      );
    }
  };
  const requestRef = useRef(0);

  const needsFetch =
    Boolean(conditions) && meta?.requestKey !== conditions.request_key;

  const load = useCallback(
    async (nextConditions) => {
      const ticket = ++requestRef.current;
      setStatus("loading");
      setError("");
      try {
        const body = await recommend(requestBody(nextConditions, 1));
        if (ticket !== requestRef.current) return;
        setResults(body.results ?? [], {
          total: body.total ?? 0,
          page: 1,
          understood: body.understood ?? null,
          requestKey: nextConditions.request_key,
        });
        setStatus("idle");
      } catch (err) {
        if (ticket !== requestRef.current) return;
        setError(err.message);
        setStatus("error");
      }
    },
    [setResults],
  );

  useEffect(() => {
    if (needsFetch) load(conditions);
  }, [needsFetch, conditions, load]);

  // 거르기·정렬이 바뀌면 남겨 둔다
  const requestKey = conditions?.request_key;
  useEffect(() => {
    if (!requestKey) return;
    writeView({
      requestKey,
      tab,
      categories,
      sort,
      scrollY: scrollRef.current,
    });
  }, [requestKey, tab, categories, sort]);

  // 스크롤 위치는 화면을 떠날 때 남긴다
  useEffect(() => {
    const onScroll = () => {
      scrollRef.current = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      const view = readView(requestKey);
      if (view) writeView({ ...view, scrollY: scrollRef.current });
    };
  }, [requestKey]);

  const loadMore = async () => {
    setIsLoadingMore(true);
    try {
      const nextPage = (meta?.page ?? 1) + 1;
      const body = await recommend(requestBody(conditions, nextPage));
      const seen = new Set(results.map((r) => r.policy_id));
      setResults(
        [
          ...results,
          ...(body.results ?? []).filter((r) => !seen.has(r.policy_id)),
        ],
        { ...meta, page: nextPage, total: body.total ?? meta.total },
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoadingMore(false);
    }
  };

  // 카드 안에서 소득을 알려 주면 그 소득으로 조건을 바꿔 전체를 다시 판정한다
  const retryWithIncome = async (policyId, income) => {
    const before = new Map(results.map((r) => [r.policy_id, r.eligibility]));
    const next = {
      ...conditions,
      ...toIncomePayload(income),
      income_input: income,
      request_key: Date.now(),
    };
    const body = await recommend(requestBody(next, 1));
    const nextResults = body.results ?? [];
    setConditions(next);
    setResults(nextResults, {
      total: body.total ?? 0,
      page: 1,
      understood: body.understood ?? meta?.understood ?? null,
      requestKey: next.request_key,
    });
    setChangedIds(
      new Set(
        nextResults
          .filter(
            (r) =>
              before.has(r.policy_id) &&
              before.get(r.policy_id) !== r.eligibility,
          )
          .map((r) => r.policy_id)
          .concat(policyId),
      ),
    );
  };

  const counts = useMemo(() => {
    const byCategory = categories.length
      ? results.filter((r) => categories.includes(r.category))
      : results;
    return byCategory.reduce(
      (acc, r) => ({ ...acc, [r.eligibility]: (acc[r.eligibility] ?? 0) + 1 }),
      { all: byCategory.length },
    );
  }, [results, categories]);

  const visible = useMemo(() => {
    let list = results;
    if (categories.length)
      list = list.filter((r) => categories.includes(r.category));
    if (tab !== "all") list = list.filter((r) => r.eligibility === tab);
    if (sort === "deadline") {
      list = [...list].sort(
        (a, b) => deadlineOrder(a.days_left) - deadlineOrder(b.days_left),
      );
    }
    return list;
  }, [results, categories, tab, sort]);

  const tabItems = [
    { value: "all", label: "전체", count: counts.all ?? 0 },
    ...Object.entries(ELIGIBILITY).map(([value, label]) => ({
      value,
      label,
      count: counts[value] ?? 0,
    })),
  ];

  const toggleCategory = (category) =>
    setCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category],
    );

  const chips = conditionItems(conditions);
  const isLoading = status === "loading" || needsFetch;

  // 돌아왔을 때 결과가 그려진 뒤 한 번만 이전 위치로
  useEffect(() => {
    if (restoredRef.current || isLoading || results.length === 0) return;
    restoredRef.current = true;
    if (!savedView?.scrollY) return;
    // 화면 이동 때 맨 위로 올리는 처리(PageLayout)와 그리기가 끝난 다음에 옮긴다
    const y = savedView.scrollY;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => window.scrollTo(0, y)),
    );
  }, [isLoading, results.length, savedView]);
  const hasMore = !isLoading && meta && results.length < (meta.total ?? 0);

  // 조건 없이 들어온 경우
  if (!conditions) {
    return (
      <PageLayout activeMenu="results">
        <PageContainer className={styles.page}>
          <h1 className={styles.title}>추천 결과</h1>
          <div className={styles.state}>
            <StatePanel
              kind="empty"
              title="아직 입력한 조건이 없어요"
              description="나이, 거주지, 소득, 현재 상태만 알려 주시면 신청 가능한 정책을 찾아 드려요."
              actions={
                <Button as={Link} to="/find">
                  조건 입력하러 가기
                </Button>
              }
            />
          </div>
        </PageContainer>
      </PageLayout>
    );
  }

  return (
    <PageLayout activeMenu="results">
      <PageContainer className={styles.page}>
        <header className={styles.head}>
          <h1 className={styles.title}>추천 결과</h1>
          <div className={styles.headRow}>
            <ConditionChips
              label="내 조건"
              items={chips}
              className={styles.webOnly}
            />
            <div className={`${styles.headActions} ${styles.webOnly}`}>
              <SortSelect
                options={SORT_OPTIONS}
                value={sort}
                onChange={setSort}
              />
              <Link to="/find" className={styles.editLink}>
                조건 수정
              </Link>
            </div>
          </div>

          {/* 모바일: 한 줄 요약 + 조건 수정 */}
          <div className={`${styles.summary} ${styles.mobileOnly}`}>
            <div>
              <p className={styles.summaryLabel}>내 조건</p>
              <p className={styles.summaryText}>
                {chips.map((c) => c.label).join(" · ")}
              </p>
            </div>
            <Link to="/find" className={styles.summaryEdit}>
              조건 수정
            </Link>
          </div>

          {meta?.understood?.summary && (
            <p className={styles.understood}>
              <strong>AI가 이해한 상황</strong> {meta.understood.summary}
            </p>
          )}
          <p className={`${styles.notice} ${styles.webOnly}`}>
            AI 판정은 정책 원문을 근거로 한 참고 결과예요. 최종 자격은 각 정책의
            운영 기관 공고에서 확인하세요.
          </p>
        </header>

        <div className={styles.body}>
          <aside className={styles.side} aria-label="결과 거르기">
            <div className={styles.filterGroup}>
              <h2 className={`${styles.filterTitle} ${styles.webOnly}`}>
                판정
              </h2>
              <div className={styles.webOnly}>
                <Tabs
                  items={tabItems}
                  value={tab}
                  onChange={setTab}
                  direction="vertical"
                  label="판정으로 거르기"
                />
              </div>
              <div className={styles.mobileOnly}>
                <Tabs
                  items={tabItems}
                  value={tab}
                  onChange={setTab}
                  label="판정으로 거르기"
                />
              </div>
            </div>
            <div className={`${styles.filterGroup} ${styles.categoryGroup}`}>
              <h2 className={styles.filterTitle} id={`${id}-category`}>
                분야
              </h2>
              <div
                className={styles.categoryChips}
                role="group"
                aria-labelledby={`${id}-category`}
              >
                {CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={categories.includes(category)}
                    className={`${styles.categoryChip} ${categories.includes(category) ? styles.isSelected : ""}`}
                    onClick={() => toggleCategory(category)}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          <section className={styles.list} aria-label="추천 정책 목록">
            {/* 모바일: 총 건수 + 분야·정렬 */}
            <div className={`${styles.listBar} ${styles.mobileOnly}`}>
              <p className={styles.total}>
                총 <strong>{isLoading ? "-" : visible.length}</strong>건
              </p>
              <div className={styles.mobileFilters}>
                <label className={styles.mobileSelect}>
                  <span>분야</span>
                  <select
                    value={categories[0] ?? ""}
                    onChange={(event) =>
                      setCategories(
                        event.target.value ? [event.target.value] : [],
                      )
                    }
                  >
                    <option value="">전체</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <ChevronDown aria-hidden="true" />
                </label>
                <label className={styles.mobileSelect}>
                  <span>정렬</span>
                  <select
                    value={sort}
                    onChange={(event) => setSort(event.target.value)}
                  >
                    {SORT_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown aria-hidden="true" />
                </label>
              </div>
            </div>

            {isLoading && (
              <>
                <JudgeProgress />
                {[0, 1, 2].map((key) => (
                  <SkeletonCard key={key} />
                ))}
              </>
            )}

            {!isLoading && status === "error" && (
              <StatePanel
                kind="error"
                description={error || undefined}
                actions={
                  <>
                    <Button onClick={() => load(conditions)}>다시 시도</Button>
                    <Button
                      variant="secondary"
                      onClick={() => navigate("/find")}
                    >
                      조건 수정
                    </Button>
                  </>
                }
              />
            )}

            {!isLoading && status !== "error" && results.length === 0 && (
              <StatePanel
                kind="empty"
                actions={
                  <>
                    <Button as={Link} to="/find">
                      조건 수정
                    </Button>
                    <Button as={Link} to="/chat" variant="secondary">
                      AI에게 물어보기
                    </Button>
                  </>
                }
              />
            )}

            {!isLoading &&
              status !== "error" &&
              results.length > 0 &&
              visible.length === 0 && (
                <p className={styles.noMatch}>
                  이 조건에 맞는 정책이 없어요.{" "}
                  <button
                    type="button"
                    className={styles.textButton}
                    onClick={() => {
                      setTab("all");
                      setCategories([]);
                    }}
                  >
                    거르기 풀기
                  </button>
                </p>
              )}

            {saveNotice && (
              <p className={styles.saveNotice} role="alert">
                {saveNotice}
              </p>
            )}

            {!isLoading &&
              visible.map((policy) => {
                const isChanged = changedIds.has(policy.policy_id);
                const canRetry = canRetryWithIncome(policy, conditions);
                return (
                  <PolicyCard
                    key={policy.policy_id}
                    policy={policy}
                    variant="result"
                    headingLevel={2}
                    isSaved={favorites.isSaved(policy.policy_id)}
                    onToggleSave={toggleSave}
                    className={isChanged ? styles.changed : undefined}
                  >
                    {isChanged || canRetry ? (
                      <>
                        {isChanged && (
                          <p className={styles.changedNote} role="status">
                            알려 주신 소득으로 다시 판정했어요.
                          </p>
                        )}
                        {canRetry && (
                          <RetryPanel
                            onSubmit={(income) =>
                              retryWithIncome(policy.policy_id, income)
                            }
                          />
                        )}
                      </>
                    ) : undefined}
                  </PolicyCard>
                );
              })}

            {hasMore && (
              <Button
                variant="secondary"
                className={styles.more}
                isLoading={isLoadingMore}
                onClick={loadMore}
              >
                결과 더 보기
              </Button>
            )}

            {!isLoading && results.length > 0 && (
              <p className={`${styles.notice} ${styles.mobileOnly}`}>
                AI 판정은 정책 원문을 근거로 한 참고 결과예요. 최종 자격은 각
                정책의 운영 기관 공고에서 확인하세요.
              </p>
            )}
          </section>
        </div>
      </PageContainer>

      <LoginPromptModal
        isOpen={isLoginPromptOpen}
        onClose={() => setIsLoginPromptOpen(false)}
        reason="save"
      />
    </PageLayout>
  );
}

// 확인 필요 카드 안: 월 소득을 알려 주면 다시 판정
function RetryPanel({ onSubmit }) {
  const id = useId();
  const [amount, setAmount] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!amount) {
      setError("금액을 입력해 주세요.");
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      await onSubmit({ mode: "month", amount });
    } catch (err) {
      setError(
        err.message || "다시 판정하지 못했어요. 잠시 후 다시 시도해 주세요.",
      );
      setIsLoading(false);
    }
  };

  return (
    <form className={styles.retry} onSubmit={handleSubmit} noValidate>
      <label htmlFor={`${id}-amount`} className={styles.retryLabel}>
        월 알바 소득을 알려 주시면 다시 판정해요
      </label>
      <div className={styles.retryControls}>
        <div className={styles.retryInput}>
          <input
            id={`${id}-amount`}
            inputMode="numeric"
            placeholder="예: 80"
            value={amount}
            aria-invalid={error ? "true" : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(event) =>
              setAmount(event.target.value.replace(/[^0-9]/g, ""))
            }
          />
          <span aria-hidden="true">만 원</span>
        </div>
        <Button
          type="submit"
          isLoading={isLoading}
          className={styles.retryButton}
        >
          다시 판정
        </Button>
      </div>
      {error && (
        <p id={`${id}-error`} className={styles.retryError}>
          {error}
        </p>
      )}
    </form>
  );
}
