import { useState } from "react";
import { Link } from "react-router-dom";
import PageContainer from "../../components/layout/PageContainer";
import Button from "../../components/ui/Button";
import Tabs from "../../components/ui/Tabs";
import SortSelect from "../../components/ui/SortSelect";
import IncomeInput from "../../components/ui/IncomeInput";
import EligibilityBadge from "../../components/policy/EligibilityBadge";
import DdayBadge from "../../components/policy/DdayBadge";
import CategoryTag from "../../components/policy/CategoryTag";
import NewBadge from "../../components/policy/NewBadge";
import ReasonItem from "../../components/policy/ReasonItem";
import SourceQuote from "../../components/policy/SourceQuote";
import SaveButton from "../../components/policy/SaveButton";
import PolicyCard from "../../components/policy/PolicyCard";
import ConditionChips from "../../components/policy/ConditionChips";
import JudgeProgress from "../../components/policy/JudgeProgress";
import SkeletonCard from "../../components/policy/SkeletonCard";
import { toIncomePayload, formatIncome } from "../../utils/income.js";
import styles from "./ComponentsPage.module.css";
import pageStyles from "./PolicyComponentsPage.module.css";

// A 담당(판정 흐름) 공통 컴포넌트 확인용 화면 — /dev/components/policy
// 백엔드 응답과 같은 모양의 예시 데이터. 실제처럼 보이는 금액·날짜는 쓰지 않는다.
const SAMPLE_POLICIES = [
  {
    policy_id: "sample-1",
    name: "[정책명] 청년 월세 지원",
    category: "주거",
    summary: "무주택 청년의 월세 부담을 덜어 주는 정책이에요. [지원 내용 요약]",
    operating_org: "[운영 기관]",
    eligibility: "eligible",
    apply_period: "[기간]",
    days_left: 12,
    reasons: [
      { condition: "나이", result: "met", detail: "나이 19~39세 조건 충족" },
      { condition: "지역", result: "met", detail: "서울 거주 조건 충족" },
      { condition: "소득", result: "met", detail: "소득 기준 충족" },
    ],
  },
  {
    policy_id: "sample-2",
    name: "[정책명] 청년 구직 활동 지원",
    category: "일자리",
    summary: "구직 중인 청년에게 활동비를 지원해요. [지원 내용 요약]",
    operating_org: "[운영 기관]",
    eligibility: "check_needed",
    apply_period: "[기간]",
    days_left: 5,
    reasons: [
      { condition: "나이", result: "met", detail: "나이 조건 충족" },
      { condition: "취업 상태", result: "met", detail: "미취업 상태 조건 충족" },
      { condition: "소득", result: "unknown", detail: "알바 소득 포함 여부 확인 필요" },
    ],
  },
  {
    policy_id: "sample-3",
    name: "[정책명] 대학생 학업 장려 지원",
    category: "교육",
    summary: "재학 중인 대학생의 학업을 지원해요. [지원 내용 요약]",
    operating_org: "[운영 기관]",
    eligibility: "ineligible",
    apply_period: "[기간]",
    days_left: null,
    reasons: [
      { condition: "나이", result: "met", detail: "나이 조건 충족" },
      { condition: "학력", result: "unmet", detail: "재학생 대상 — 졸업자 제외" },
    ],
  },
];

const JUDGE_TABS = [
  { value: "all", label: "전체", count: "[N]" },
  { value: "eligible", label: "가능", count: "[N]" },
  { value: "check_needed", label: "확인 필요", count: "[N]" },
  { value: "ineligible", label: "불가", count: "[N]" },
];

const CATEGORY_TABS = ["일자리", "주거", "교육", "금융·복지·문화", "참여·기반"].map(
  (category) => ({ value: category, label: category }),
);

const SORT_OPTIONS = [
  { value: "recommend", label: "추천순" },
  { value: "eligible_first", label: "가능 먼저" },
  { value: "deadline", label: "마감 임박순" },
];

export default function PolicyComponentsPage() {
  const [conditions, setConditions] = useState([
    { key: "age", label: "26세" },
    { key: "region", label: "서울특별시" },
    { key: "job", label: "구직 중" },
    { key: "income", label: "알바 소득 있음" },
  ]);
  const [judgeTab, setJudgeTab] = useState("all");
  const [categoryTab, setCategoryTab] = useState("주거");
  const [sort, setSort] = useState("eligible_first");
  const [income, setIncome] = useState({ mode: "month", amount: "250" });
  const [saved, setSaved] = useState({ "sample-2": true });
  const [retryIncome, setRetryIncome] = useState({ mode: "month", amount: "" });

  const toggleSave = (policy) =>
    setSaved((prev) => ({ ...prev, [policy.policy_id]: !prev[policy.policy_id] }));

  return (
    <PageContainer className={styles.page}>
      <h1 className={styles.title}>A 컴포넌트 확인용 화면</h1>
      <p>
        <Link to="/dev/components">← B 컴포넌트 화면</Link>
      </p>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>배지 · 태그</h2>
        <h3 className={styles.subTitle}>EligibilityBadge</h3>
        <div className={styles.row}>
          <EligibilityBadge value="eligible" />
          <EligibilityBadge value="check_needed" />
          <EligibilityBadge value="ineligible" />
        </div>
        <h3 className={styles.subTitle}>DdayBadge (12 · 0 · null · -3)</h3>
        <div className={styles.row}>
          <DdayBadge daysLeft={12} />
          <DdayBadge daysLeft={0} />
          <DdayBadge daysLeft={null} />
          <DdayBadge daysLeft={-3} />
        </div>
        <h3 className={styles.subTitle}>CategoryTag · NewBadge · SaveButton</h3>
        <div className={styles.row}>
          <CategoryTag category="주거" />
          <CategoryTag category="금융·복지·문화" />
          <NewBadge />
          <SaveButton isSaved={false} policyName="[정책명]" onToggle={() => {}} />
          <SaveButton isSaved policyName="[정책명]" onToggle={() => {}} />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>ReasonItem</h2>
        <h3 className={styles.subTitle}>compact (카드)</h3>
        <ul style={{ display: "grid", gap: 8, padding: 0, margin: 0 }}>
          <ReasonItem result="met" text="나이 19~39세 조건 충족" />
          <ReasonItem result="unknown" text="알바 소득 포함 여부 확인 필요" />
          <ReasonItem result="unmet" text="재학생 대상 — 졸업자 제외" />
        </ul>
        <h3 className={styles.subTitle}>detailed (정책 상세)</h3>
        <ul style={{ display: "grid", gap: 16, padding: 0, margin: 0 }}>
          <ReasonItem
            variant="detailed"
            result="met"
            text="소득 기준 충족"
            detail="내 소득 · 추정 연소득 [N]만 원 · 근거 · [판단 근거 설명]"
          />
        </ul>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>SourceQuote</h2>
        <SourceQuote
          text="[공고문 앞부분 문장]. [공고문의 연령 조건 문장]. [지원 내용 문장]. [공고문의 거주지 조건 문장]. [신청 절차 문장]."
          highlights={["[공고문의 연령 조건 문장]", "[공고문의 거주지 조건 문장]"]}
          url="https://www.youthcenter.go.kr"
        />
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>ConditionChips</h2>
        <ConditionChips
          label="AI가 이해한 내 조건"
          items={conditions}
          onRemove={(key) => setConditions((prev) => prev.filter((c) => c.key !== key))}
          onAdd={() =>
            setConditions((prev) => [
              ...prev,
              { key: `extra-${prev.length}`, label: "[추가 조건]" },
            ])
          }
        />
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Tabs · SortSelect</h2>
        <h3 className={styles.subTitle}>vertical (웹 판정 필터, 모바일은 가로)</h3>
        <div className={pageStyles.sidebar}>
          <Tabs
            label="판정"
            direction="vertical"
            items={JUDGE_TABS}
            value={judgeTab}
            onChange={setJudgeTab}
          />
        </div>
        <h3 className={styles.subTitle}>horizontal (분야)</h3>
        <Tabs label="분야" items={CATEGORY_TABS} value={categoryTab} onChange={setCategoryTab} />
        <h3 className={styles.subTitle}>SortSelect</h3>
        <SortSelect options={SORT_OPTIONS} value={sort} onChange={setSort} />
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>IncomeInput</h2>
        <IncomeInput value={income} onChange={setIncome} />
        <p className={styles.subTitle}>
          화면 표시: {formatIncome(income)} · 전송:{" "}
          <code>{JSON.stringify(toIncomePayload(income))}</code>
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>JudgeProgress · SkeletonCard</h2>
        <div style={{ display: "grid", gap: 14 }}>
          <JudgeProgress />
          <JudgeProgress done={2} total={3} />
          <SkeletonCard />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>PolicyCard · result</h2>
        <div style={{ display: "grid", gap: 14 }}>
          <PolicyCard policy={SAMPLE_POLICIES[0]} variant="result" />
          <PolicyCard policy={SAMPLE_POLICIES[1]} variant="result">
            <RetryPanel value={retryIncome} onChange={setRetryIncome} />
          </PolicyCard>
          <PolicyCard policy={SAMPLE_POLICIES[2]} variant="result" />
        </div>

        <h3 className={styles.subTitle}>search (검색어 "월세" 강조)</h3>
        <div style={{ display: "grid", gap: 14 }}>
          {SAMPLE_POLICIES.slice(0, 2).map((policy) => (
            <PolicyCard
              key={policy.policy_id}
              policy={policy}
              variant="search"
              highlight="월세"
              isSaved={Boolean(saved[policy.policy_id])}
              onToggleSave={toggleSave}
            />
          ))}
        </div>

        <h3 className={styles.subTitle}>saved</h3>
        <PolicyCard
          policy={SAMPLE_POLICIES[1]}
          variant="saved"
          isSaved={Boolean(saved["sample-2"])}
          onToggleSave={toggleSave}
        />

        <h3 className={styles.subTitle}>compact (홈 목록 · 모바일)</h3>
        <div style={{ maxWidth: 400 }}>
          <PolicyCard policy={SAMPLE_POLICIES[0]} variant="compact" />
          <PolicyCard policy={SAMPLE_POLICIES[1]} variant="compact" isNew />
        </div>
      </section>
    </PageContainer>
  );
}

// 확인 필요 카드 안 "다시 판정" 영역 (실제로는 추천 결과 화면에서 만든다)
function RetryPanel({ value, onChange }) {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        padding: "14px 16px",
        borderRadius: 12,
        background: "var(--color-bg-subtle)",
      }}
    >
      <strong>월 알바 소득을 알려 주시면 다시 판정해요</strong>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <IncomeInput label="" value={value} onChange={onChange} showHelper={false} />
        <Button variant="primary">다시 판정</Button>
      </div>
    </div>
  );
}
