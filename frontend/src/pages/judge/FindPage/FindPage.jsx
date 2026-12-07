import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import Button from "../../../components/ui/Button";
import ChipSelect from "../../../components/ui/ChipSelect";
import IncomeInput from "../../../components/ui/IncomeInput";
import ConditionChips from "../../../components/policy/ConditionChips";
import { getRegions } from "../../../api";
import { useJudge } from "../../../contexts/JudgeContext";
import { toIncomePayload, formatIncome } from "../../../utils/income";
import { parseSentence } from "../../../utils/parseSentence";
import {
  CATEGORIES,
  EDUCATION,
  EDUCATION_SHORT,
  INCOME_HELPER,
  JOB_STATUS,
  MARITAL_STATUS,
} from "../../../utils/labels";
import styles from "./FindPage.module.css";

const toOptions = (labels) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

const JOB_OPTIONS = toOptions(JOB_STATUS);
const EDUCATION_OPTIONS = toOptions(EDUCATION);
const MARITAL_OPTIONS = toOptions(MARITAL_STATUS);
const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ value: c, label: c }));

const EMPTY_FORM = {
  age: "",
  sido: "",
  regionCode: "",
  income: { mode: "month", amount: "" },
  jobStatus: "",
  education: "",
  maritalStatus: "",
  categories: [],
};

const STEPS = [
  {
    title: "규칙 판정",
    text: "나이 · 지역 · 취업 상태 · 학력 · 혼인은 API 코드값으로 판정",
  },
  { title: "AI 판정", text: "서술형 조건은 정책 원문만 근거로 AI가 판정" },
  {
    title: "근거와 함께 표시",
    text: "조건별 충족 여부와 원문 · 공고 링크를 함께 보여 줘요",
  },
];

// 저장해 둔 조건(추천 요청 바디) → 입력칸 값
function formFromConditions(conditions) {
  if (!conditions) return EMPTY_FORM;
  return {
    age: conditions.age != null ? String(conditions.age) : "",
    sido: conditions.region_code ? conditions.region_code.slice(0, 2) : "",
    regionCode: conditions.region_code ?? "",
    income: conditions.income_input ?? EMPTY_FORM.income,
    jobStatus: conditions.job_status ?? "",
    education: conditions.education ?? "",
    maritalStatus: conditions.marital_status ?? "",
    categories: conditions.categories ?? [],
  };
}

function validate(form) {
  const errors = {};
  const age = Number(form.age);
  if (!form.age) errors.age = "나이를 입력해 주세요.";
  else if (!Number.isInteger(age) || age < 0 || age > 120)
    errors.age = "나이는 숫자로 입력해 주세요.";
  if (!form.regionCode) errors.region = "시·군·구까지 골라 주세요.";
  if (form.income.mode !== "unknown" && !form.income.amount)
    errors.income = "금액을 입력하거나 '모름'을 골라 주세요.";
  if (!form.jobStatus) errors.jobStatus = "현재 상태를 골라 주세요.";
  return errors;
}

export default function FindPage() {
  const navigate = useNavigate();
  const { conditions, setConditions, setResults } = useJudge();
  const id = useId();

  const location = useLocation();

  // 서비스 홈에서 문장을 들고 오면 (navigate("/find", { state: { message } }))
  // 이전 조건은 버리고 그 문장으로 새로 시작한다. 문장 없이 오면 이전 조건을 이어서 보여 준다.
  const [homeMessage] = useState(() => {
    const value = location.state?.message;
    return typeof value === "string" && value.trim() ? value.trim() : null;
  });
  const saved = homeMessage ? null : conditions;

  const [message, setMessage] = useState(homeMessage ?? saved?.message ?? "");
  const [form, setForm] = useState(() => formFromConditions(saved));
  // 사용자가 직접 고친 칸은 문장 분석 결과로 덮어쓰지 않는다
  const [touched, setTouched] = useState(
    () => new Set(saved ? Object.keys(EMPTY_FORM) : []),
  );
  const [found, setFound] = useState([]);
  const [regions, setRegions] = useState([]);
  const [regionError, setRegionError] = useState("");
  const [errors, setErrors] = useState({});
  const [isOptionalOpen, setIsOptionalOpen] = useState(
    Boolean(saved?.education || saved?.marital_status),
  );
  const optionalRef = useRef(null);

  // 새로 고침했을 때 홈 문장으로 다시 초기화되지 않게 받은 state를 지운다
  useEffect(() => {
    if (location.state?.message) {
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    getRegions()
      .then((body) => setRegions(body.regions ?? []))
      .catch(() =>
        setRegionError("지역 목록을 불러오지 못했어요. 새로 고침해 주세요."),
      );
  }, []);

  // 문장을 쓰는 동안 잠깐 멈추면 조건을 찾아 비어 있는 칸을 채운다
  useEffect(() => {
    const timer = setTimeout(() => {
      const parsed = parseSentence(message, regions);
      const next = {};
      const keys = [];
      const apply = (key, value) => {
        if (value == null || (Array.isArray(value) && !value.length)) return;
        keys.push(key);
        if (!touched.has(key)) next[key] = value;
      };
      apply("age", parsed.age);
      if (parsed.regionCode) {
        apply("regionCode", parsed.regionCode);
        if (!touched.has("regionCode")) next.sido = parsed.sido;
      } else if (parsed.sido && !touched.has("regionCode")) {
        next.sido = parsed.sido;
      }
      apply("jobStatus", parsed.jobStatus);
      apply("education", parsed.education);
      apply("maritalStatus", parsed.maritalStatus);
      apply("income", parsed.income);
      // 관심 분야는 자동으로 채우지 않는다. 백엔드에서 분야는 '거르는' 조건이라
      // 문장에 "알바"만 써도 일자리 정책만 남게 된다. 분야는 선택 조건에서 직접 고른다.
      setFound(keys);
      if (Object.keys(next).length) setForm((prev) => ({ ...prev, ...next }));
    }, 400);
    return () => clearTimeout(timer);
    // touched는 일부러 뺀다: 칸을 고칠 때마다 다시 채우지 않게
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message, regions]);

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setTouched((prev) => new Set(prev).add(key));
    setErrors((prev) => ({
      ...prev,
      [key === "regionCode" ? "region" : key]: undefined,
    }));
  };

  const sidoItem = regions.find((r) => r.code === form.sido);

  // 문장에서 찾은 조건 중 지금 칸에 들어가 있는 것만 칩으로 보여 준다
  const chips = useMemo(() => {
    const items = [];
    if (found.includes("age") && form.age)
      items.push({ key: "age", label: `${form.age}세` });
    if (found.includes("regionCode") && form.regionCode) {
      const sido = regions.find((r) => r.code === form.sido);
      const sigungu = sido?.sigungu.find((s) => s.code === form.regionCode);
      if (sigungu) items.push({ key: "regionCode", label: sigungu.name });
    }
    if (found.includes("jobStatus") && form.jobStatus)
      items.push({ key: "jobStatus", label: JOB_STATUS[form.jobStatus] });
    if (found.includes("education") && form.education)
      items.push({ key: "education", label: EDUCATION_SHORT[form.education] });
    if (found.includes("maritalStatus") && form.maritalStatus)
      items.push({
        key: "maritalStatus",
        label: MARITAL_STATUS[form.maritalStatus],
      });
    if (
      found.includes("income") &&
      form.income.mode !== "unknown" &&
      form.income.amount
    )
      items.push({ key: "income", label: formatIncome(form.income) });
    return items;
  }, [found, form, regions]);

  const removeChip = (key) => {
    if (key === "regionCode") update("sido", "");
    update(key, key === "income" ? EMPTY_FORM.income : "");
  };

  const openOptional = () => {
    setIsOptionalOpen(true);
    requestAnimationFrame(() =>
      optionalRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      }),
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    const firstKey = Object.keys(nextErrors)[0];
    if (firstKey) {
      document.getElementById(`${id}-${firstKey}`)?.focus();
      return;
    }

    const sigungu = sidoItem?.sigungu.find((s) => s.code === form.regionCode);
    const body = {
      age: Number(form.age),
      region_code: form.regionCode,
      region_name:
        sidoItem && sigungu ? `${sidoItem.name} ${sigungu.name}` : undefined,
      job_status: form.jobStatus,
      education: form.education || undefined,
      marital_status: form.maritalStatus || undefined,
      categories: form.categories,
      message: message.trim() || undefined,
      ...toIncomePayload(form.income),
      // 아래 두 값은 화면 복원용 (백엔드는 모르는 키를 무시한다)
      income_input: form.income,
      request_key: Date.now(),
    };
    setConditions(body);
    setResults([], null);
    navigate("/results");
  };

  const errorText = (key) =>
    errors[key] ? (
      <p id={`${id}-${key}-error`} className={styles.error}>
        {errors[key]}
      </p>
    ) : null;

  return (
    <PageLayout activeMenu="find">
      <PageContainer className={styles.page}>
        <header className={styles.head}>
          <h1 className={styles.title}>조건 입력</h1>
          <p className={styles.intro}>
            문장으로 쓰거나 항목을 직접 입력하세요. 필수 조건 4가지만 있으면
            바로 찾을 수 있어요.
          </p>
        </header>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <section className={styles.sentence}>
            <label htmlFor={`${id}-message`} className={styles.sectionTitle}>
              내 상황을 문장으로
            </label>
            <textarea
              id={`${id}-message`}
              className={styles.textarea}
              placeholder="나이, 거주지역, 소득, 재직 여부 등 현재 상황을 자유롭게 알려주세요."
              maxLength={1000}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
            {message.trim() && (
              <div className={styles.found}>
                <p className={styles.foundTitle}>문장에서 찾은 조건</p>
                <ConditionChips
                  label={null}
                  items={chips}
                  onRemove={removeChip}
                  onAdd={openOptional}
                />
                <p className={styles.foundNote}>
                  {chips.length || found.length
                    ? "틀린 조건은 지우거나 아래에서 고쳐 주세요. 판정은 이 조건으로 진행돼요."
                    : "문장에서 찾은 조건이 아직 없어요. 아래 칸에 직접 입력해 주세요."}
                </p>
              </div>
            )}
          </section>

          <section
            className={styles.required}
            aria-labelledby={`${id}-required`}
          >
            <h2 id={`${id}-required`} className={styles.sectionTitle}>
              필수 조건
            </h2>
            <div className={styles.rows}>
              <div className={`${styles.row} ${styles.rowSplit}`}>
                <div className={styles.cell}>
                  <label htmlFor={`${id}-age`} className={styles.rowLabel}>
                    나이
                  </label>
                  <div className={styles.control}>
                    <div
                      className={`${styles.ageBox} ${errors.age ? styles.isError : ""}`}
                    >
                      <input
                        id={`${id}-age`}
                        className={styles.ageInput}
                        inputMode="numeric"
                        maxLength={3}
                        placeholder="예: 26"
                        value={form.age}
                        aria-invalid={errors.age ? "true" : undefined}
                        aria-describedby={
                          errors.age ? `${id}-age-error` : undefined
                        }
                        onChange={(event) =>
                          update(
                            "age",
                            event.target.value.replace(/[^0-9]/g, ""),
                          )
                        }
                      />
                      <span className={styles.unit} aria-hidden="true">
                        세
                      </span>
                    </div>
                    {errorText("age")}
                  </div>
                </div>

                <div className={styles.cell}>
                  <span id={`${id}-region-label`} className={styles.rowLabel}>
                    거주지
                  </span>
                  <div className={styles.control}>
                    <div className={styles.selects}>
                      <div className={styles.selectBox}>
                        <select
                          id={`${id}-region`}
                          className={`${styles.select} ${errors.region && !form.sido ? styles.isError : ""}`}
                          aria-label="거주지 시·도"
                          value={form.sido}
                          disabled={!regions.length}
                          onChange={(event) => {
                            update("sido", event.target.value);
                            update("regionCode", "");
                          }}
                        >
                          <option value="">시·도</option>
                          {regions.map((r) => (
                            <option key={r.code} value={r.code}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className={styles.chevron}
                          aria-hidden="true"
                        />
                      </div>
                      <div className={styles.selectBox}>
                        <select
                          className={`${styles.select} ${errors.region && form.sido ? styles.isError : ""}`}
                          aria-label="거주지 시·군·구"
                          value={form.regionCode}
                          disabled={!sidoItem}
                          aria-invalid={errors.region ? "true" : undefined}
                          aria-describedby={
                            errors.region ? `${id}-region-error` : undefined
                          }
                          onChange={(event) =>
                            update("regionCode", event.target.value)
                          }
                        >
                          <option value="">시·군·구</option>
                          {sidoItem?.sigungu.map((s) => (
                            <option key={s.code} value={s.code}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className={styles.chevron}
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                    {regionError && (
                      <p className={styles.error}>{regionError}</p>
                    )}
                    {errorText("region")}
                  </div>
                </div>
              </div>

              <div className={styles.row}>
                <span className={styles.rowLabel}>소득</span>
                <div
                  className={styles.control}
                  id={`${id}-income`}
                  tabIndex={-1}
                >
                  <IncomeInput
                    label=""
                    value={form.income}
                    onChange={(value) => update("income", value)}
                    showHelper={false}
                  />
                  {errors.income
                    ? errorText("income")
                    : INCOME_HELPER[form.income.mode] && (
                        <p className={styles.helper}>
                          {INCOME_HELPER[form.income.mode]}
                        </p>
                      )}
                </div>
              </div>

              <div className={`${styles.row} ${styles.rowStack}`}>
                <span className={styles.rowLabel} id={`${id}-job-label`}>
                  현재 상태
                </span>
                <div
                  className={styles.control}
                  id={`${id}-jobStatus`}
                  tabIndex={-1}
                >
                  <ChipSelect
                    options={JOB_OPTIONS}
                    value={form.jobStatus}
                    onChange={(value) => update("jobStatus", value)}
                  />
                  {errorText("jobStatus")}
                </div>
              </div>
            </div>
          </section>

          <section
            ref={optionalRef}
            className={`${styles.optional} ${isOptionalOpen ? styles.isOpen : ""}`}
          >
            <button
              type="button"
              className={styles.optionalToggle}
              aria-expanded={isOptionalOpen}
              aria-controls={`${id}-optional`}
              onClick={() => setIsOptionalOpen((open) => !open)}
            >
              <span className={styles.optionalText}>
                <span className={styles.optionalTitle}>
                  선택 조건 더 입력하기
                </span>
                <span className={styles.optionalNote}>
                  학력 · 혼인 · 관심 분야 — 입력할수록 판정이 정확해져요
                </span>
              </span>
              <ChevronDown className={styles.optionalIcon} aria-hidden="true" />
            </button>
            {isOptionalOpen && (
              <div id={`${id}-optional`} className={styles.optionalBody}>
                <ChipSelect
                  label="학력"
                  options={EDUCATION_OPTIONS}
                  value={form.education}
                  onChange={(value) => update("education", value)}
                />
                <ChipSelect
                  label="혼인"
                  options={MARITAL_OPTIONS}
                  value={form.maritalStatus}
                  onChange={(value) => update("maritalStatus", value)}
                />
                <ChipSelect
                  label="관심 분야"
                  multiple
                  options={CATEGORY_OPTIONS}
                  value={form.categories}
                  onChange={(value) => update("categories", value)}
                />
                {(form.education ||
                  form.maritalStatus ||
                  form.categories.length > 0) && (
                  <button
                    type="button"
                    className={styles.clear}
                    onClick={() => {
                      update("education", "");
                      update("maritalStatus", "");
                      update("categories", []);
                    }}
                  >
                    선택 조건 비우기
                  </button>
                )}
              </div>
            )}
          </section>

          <div className={styles.submit}>
            <Button type="submit" size="lg">
              신청 가능한 정책 찾기
            </Button>
          </div>
        </form>

        <aside className={styles.how} aria-labelledby={`${id}-how`}>
          <h2 id={`${id}-how`} className={styles.howTitle}>
            이렇게 판정해요
          </h2>
          <ol className={styles.steps}>
            {STEPS.map((step, index) => (
              <li key={step.title} className={styles.step}>
                <span className={styles.stepNumber} aria-hidden="true">
                  {index + 1}
                </span>
                <span className={styles.stepBody}>
                  <span className={styles.stepTitle}>{step.title}</span>
                  <span className={styles.stepText}>{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </aside>
      </PageContainer>
    </PageLayout>
  );
}
