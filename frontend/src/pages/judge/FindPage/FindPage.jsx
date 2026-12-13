import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import Button from "../../../components/ui/Button";
import Checkbox from "../../../components/ui/Checkbox";
import ChipSelect from "../../../components/ui/ChipSelect";
import IncomeInput from "../../../components/ui/IncomeInput";
import ConditionChips from "../../../components/policy/ConditionChips";
import { getMe, getRegions, updateMe } from "../../../api";
import { useAuth } from "../../../contexts/AuthContext.jsx";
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
import { ROUTES } from "../../../utils/routes.js";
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

// 만 나이 (백엔드 calc_age와 같은 계산)
function ageFrom(birthDate, today = new Date()) {
  const [y, m, d] = String(birthDate).split("-").map(Number);
  if (!y || !m || !d) return null;
  const beforeBirthday =
    today.getMonth() + 1 < m ||
    (today.getMonth() + 1 === m && today.getDate() < d);
  return today.getFullYear() - y - (beforeBirthday ? 1 : 0);
}

// 내 정보(GET /api/me의 profile) → 입력칸 값. 없는 값은 비워 둔다
function formFromProfile(profile) {
  const age = profile.birth_date ? ageFrom(profile.birth_date) : null;
  let income = EMPTY_FORM.income;
  if (profile.annual_income != null) {
    // 월 소득으로 저장한 값(월 × 12)만 월로 되돌린다. 12로 나누어떨어지지 않으면 반올림하다
    // 다시 저장할 때마다 금액이 조금씩 바뀌므로 연 소득으로 보여 준다
    income =
      profile.income_is_estimated && profile.annual_income % 12 === 0
        ? {
            mode: "month",
            amount: String(Math.round(profile.annual_income / 12)),
          }
        : { mode: "year", amount: String(profile.annual_income) };
  }
  return {
    age: age != null ? String(age) : "",
    sido: profile.region_code ? profile.region_code.slice(0, 2) : "",
    regionCode: profile.region_code ?? "",
    income,
    jobStatus: profile.job_status ?? "",
    education: profile.education ?? "",
    maritalStatus: profile.marital_status ?? "",
    // 관심 분야는 내 정보에 두지 않는다. 한 번 고른 분야가 남으면 오늘의 추천이 계속 그 분야로 좁혀진다
    categories: [],
  };
}

const isBlank = (key, value) =>
  key === "income"
    ? value.mode !== "unknown" && !value.amount
    : Array.isArray(value)
      ? value.length === 0
      : !value;

// 내 정보에 조건을 저장한 적이 있는지 (생년월일은 마이페이지에서 따로 넣는다)
const hasSavedConditions = (profile) =>
  Boolean(profile?.region_code || profile?.job_status);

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
  // 마이페이지 "조건 수정"에서 오면 (navigate("/find", { state: { editProfile: true } }))
  // 이전 조건 대신 내 정보로 채워서 시작하고, 고친 값을 내 정보에 저장하도록 체크해 둔다
  const [isEditingProfile] = useState(
    () => location.state?.editProfile === true,
  );
  const saved = homeMessage || isEditingProfile ? null : conditions;

  const [message, setMessage] = useState(homeMessage ?? saved?.message ?? "");
  const [form, setForm] = useState(() => formFromConditions(saved));
  // 사용자가 직접 고친 칸은 문장 분석 결과로 덮어쓰지 않는다
  const [touched, setTouched] = useState(
    () => new Set(saved ? Object.keys(EMPTY_FORM) : []),
  );
  // 문장에서 찾은 조건 { 칸 이름: 값 }
  const [found, setFound] = useState({});
  // 직전 문장 분석 결과. 문장에서 어떤 조건이 바뀌었는지 알기 위해 둔다
  const lastParsedRef = useRef({});
  // 화면을 열 때의 문장. 이 문장 그대로면 직접 고친 칸을 덮어쓰지 않는다 (돌아왔을 때 고친 값 유지)
  const initialMessageRef = useRef(message);
  const [regions, setRegions] = useState([]);
  const [regionError, setRegionError] = useState("");
  const [errors, setErrors] = useState({});
  const [isOptionalOpen, setIsOptionalOpen] = useState(
    Boolean(saved?.education || saved?.marital_status),
  );
  const optionalRef = useRef(null);

  // 로그인했으면 내 정보로 빈 칸을 채우고, 찾은 조건을 내 정보에 저장할 수 있게 한다
  const { token, isLoggedIn } = useAuth();
  const [profile, setProfile] = useState(null);
  const [filledFromProfile, setFilledFromProfile] = useState([]);
  const [saveToProfile, setSaveToProfile] = useState(false);

  useEffect(() => {
    setProfile(null);
    setFilledFromProfile([]);
    if (!isLoggedIn || !token) return undefined;
    let ignore = false;
    getMe(token)
      .then((me) => !ignore && setProfile(me.profile ?? null))
      // 내 정보를 못 불러와도 직접 입력하면 된다
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [isLoggedIn, token]);

  // 내 정보가 오면 사용자가 아직 손대지 않은 빈 칸만 채운다 (문장에서 찾은 값과 직접 고친 값이 먼저)
  useEffect(() => {
    if (!profile) return;
    setSaveToProfile(isEditingProfile || hasSavedConditions(profile));
    const fromProfile = formFromProfile(profile);
    const next = {};
    Object.keys(EMPTY_FORM).forEach((key) => {
      if (key === "sido") return;
      if (touched.has(key) || !isBlank(key, form[key])) return;
      if (isBlank(key, fromProfile[key])) return;
      next[key] = fromProfile[key];
      if (key === "regionCode") next.sido = fromProfile.sido;
    });
    const keys = Object.keys(next).filter((key) => key !== "sido");
    if (!keys.length) return;
    setForm((prev) => ({ ...prev, ...next }));
    setFilledFromProfile(keys);
    if (next.education || next.maritalStatus || next.categories?.length) {
      setIsOptionalOpen(true);
    }
    // 내 정보가 왔을 때 한 번만 채운다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  // 새로 고침했을 때 홈 문장으로 다시 초기화되지 않게 받은 state를 지운다
  useEffect(() => {
    // (마이페이지에서 온 표시는 남겨 둔다. 새로 고침해도 내 정보로 다시 채우면 되기 때문이다)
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

  // 문장을 쓰는 동안 잠깐 멈추면 조건을 찾아 칸을 채운다.
  // 직접 고친 칸은 그대로 두지만, 문장에서 그 조건이 새로 나오거나 바뀌면 문장 쪽을 따른다
  // (예: 나이 칸에 23을 넣은 뒤 문장에 "27살"이라고 쓰면 27로 바꾼다)
  useEffect(() => {
    const timer = setTimeout(() => {
      const parsed = parseSentence(message, regions);
      const isEditedSentence = message !== initialMessageRef.current;
      const next = {};
      const foundNow = {};
      const apply = (key, value) => {
        if (value == null || (Array.isArray(value) && !value.length)) return;
        foundNow[key] = value;
        const changed =
          isEditedSentence &&
          JSON.stringify(value) !== lastParsedRef.current[key];
        if (!touched.has(key) || changed) next[key] = value;
      };
      apply("age", parsed.age);
      if (parsed.regionCode) {
        apply("regionCode", parsed.regionCode);
        if ("regionCode" in next) next.sido = parsed.sido;
      } else if (parsed.sido && !touched.has("regionCode")) {
        next.sido = parsed.sido;
      }
      apply("jobStatus", parsed.jobStatus);
      apply("education", parsed.education);
      apply("maritalStatus", parsed.maritalStatus);
      apply("income", parsed.income);
      // 관심 분야는 자동으로 채우지 않는다. 백엔드에서 분야는 '거르는' 조건이라
      // 문장에 "알바"만 써도 일자리 정책만 남게 된다. 분야는 선택 조건에서 직접 고른다.
      lastParsedRef.current = Object.fromEntries(
        Object.entries(foundNow).map(([key, value]) => [
          key,
          JSON.stringify(value),
        ]),
      );
      setFound(foundNow);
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

  // 문장에서 찾은 조건 중 지금 칸 값과 같은 것만 칩으로 보여 준다
  // (직접 다른 값으로 고친 조건은 "문장에서 찾은 조건"이 아니므로 뺀다)
  const chips = useMemo(() => {
    const items = [];
    const same = (key) =>
      key in found && JSON.stringify(found[key]) === JSON.stringify(form[key]);
    if (same("age") && form.age)
      items.push({ key: "age", label: `${form.age}세` });
    if (same("regionCode") && form.regionCode) {
      const sido = regions.find((r) => r.code === form.sido);
      const sigungu = sido?.sigungu.find((s) => s.code === form.regionCode);
      if (sigungu) items.push({ key: "regionCode", label: sigungu.name });
    }
    if (same("jobStatus") && form.jobStatus)
      items.push({ key: "jobStatus", label: JOB_STATUS[form.jobStatus] });
    if (same("education") && form.education)
      items.push({ key: "education", label: EDUCATION_SHORT[form.education] });
    if (same("maritalStatus") && form.maritalStatus)
      items.push({
        key: "maritalStatus",
        label: MARITAL_STATUS[form.maritalStatus],
      });
    if (same("income") && form.income.mode !== "unknown" && form.income.amount)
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

  // 내 정보로 채웠다는 안내. 체크박스가 켜져 있으면 고친 값이 내 정보에도 저장된다고 알린다
  let profileNote = "";
  if (filledFromProfile.length > 0) {
    profileNote = saveToProfile
      ? "내 정보로 빈 칸을 채웠어요. 고친 값은 찾기를 누르면 내 정보에도 저장돼요."
      : "내 정보로 빈 칸을 채웠어요. 여기서 고친 값은 이번 검색에만 쓰여요.";
  } else if (isEditingProfile && profile) {
    profileNote =
      "내 정보에 저장된 조건이 없어요. 입력하고 찾기를 누르면 내 정보에 저장돼요.";
  }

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
    // 나이를 내 정보의 생년월일 그대로 두었으면 생년월일로 보낸다 (백엔드가 생일까지 따져 나이를 계산한다)
    const birthDate =
      profile?.birth_date &&
      String(ageFrom(profile.birth_date)) === String(Number(form.age))
        ? profile.birth_date
        : undefined;
    const body = {
      age: Number(form.age),
      birth_date: birthDate,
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

    // 체크했으면 이번 조건을 내 정보에 저장한다. 결과 화면은 기다리지 않는다
    if (isLoggedIn && token && saveToProfile) {
      updateMe(token, {
        region_code: body.region_code,
        job_status: body.job_status,
        education: body.education ?? null,
        marital_status: body.marital_status ?? null,
        // 관심 분야는 저장하지 않는다 (예전에 저장된 분야도 비운다)
        categories: [],
        annual_income: body.annual_income,
        income_is_estimated: body.income_is_estimated,
      }).catch(() => {
        // 저장에 실패해도 추천은 그대로 본다. 다음에 다시 저장하면 된다
      });
    }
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
          {profileNote && (
            <p className={styles.profileNote} role="status">
              {profileNote}
            </p>
          )}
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
                  {chips.length || Object.keys(found).length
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

          {isLoggedIn && profile && (
            <div
              className={`${styles.saveProfile} ${
                saveToProfile ? styles.saveProfileOn : ""
              }`}
            >
              <Checkbox
                checked={saveToProfile}
                onChange={setSaveToProfile}
                label="이 조건을 내 정보에 저장하기"
                aria-describedby={`${id}-save-note`}
                className={styles.saveProfileCheck}
              />
              {/* 체크 상태에 따라 무엇이 저장되는지 바로 알려 준다 */}
              <p
                id={`${id}-save-note`}
                className={styles.saveProfileNote}
                aria-live="polite"
              >
                {saveToProfile
                  ? "찾기를 누르면 이 조건이 내 정보에 저장돼요. 다음에 정책 찾기를 열면 자동으로 채우고, 홈의 오늘의 추천에도 써요."
                  : "이번 검색에만 쓰고 내 정보는 바꾸지 않아요."}
              </p>
              {saveToProfile && !profile.birth_date && (
                <p className={styles.saveProfileNote}>
                  오늘의 추천은{" "}
                  <Link to={ROUTES.mypageProfile} className={styles.inlineLink}>
                    내 정보
                  </Link>
                  에 생년월일도 있어야 볼 수 있어요.
                </p>
              )}
            </div>
          )}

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
