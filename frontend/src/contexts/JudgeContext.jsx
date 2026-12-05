import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

// 판정 흐름(조건 입력 → 추천 결과 → 정책 상세 → AI 상담)이 함께 쓰는 상태
// - conditions: 추천 요청 바디와 같은 모양 (age, region_code, annual_income ...)
// - results: 마지막 추천 결과 목록 (백엔드 results[] 그대로)
// - meta: 결과의 total, understood(AI가 이해한 조건), requestKey
// 새로 고침해도 남도록 sessionStorage에 둔다. 탭을 닫으면 사라진다(개인정보를 오래 남기지 않음).
const STORAGE_KEY = "1934.judge";

const JudgeContext = createContext(null);

function load() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

export function JudgeProvider({ children }) {
  const [state, setState] = useState(() => ({
    conditions: null,
    results: [],
    meta: null,
    ...load(),
  }));

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // 저장 공간이 막혀 있어도 화면은 그대로 동작
    }
  }, [state]);

  const setConditions = useCallback(
    (conditions) => setState((prev) => ({ ...prev, conditions })),
    [],
  );

  // meta: { total, understood, requestKey } — requestKey로 어떤 조건의 결과인지 구분한다
  const setResults = useCallback(
    (results, meta = null) => setState((prev) => ({ ...prev, results, meta })),
    [],
  );

  // 정책 하나의 판정만 바꾼다 (예: 상담에서 소득을 알려 줘서 다시 판정)
  const updateResult = useCallback(
    (policyId, patch) =>
      setState((prev) => ({
        ...prev,
        results: prev.results.map((item) =>
          item.policy_id === policyId ? { ...item, ...patch } : item,
        ),
      })),
    [],
  );

  const value = useMemo(
    () => ({ ...state, setConditions, setResults, updateResult }),
    [state, setConditions, setResults, updateResult],
  );

  return (
    <JudgeContext.Provider value={value}>{children}</JudgeContext.Provider>
  );
}

export function useJudge() {
  const context = useContext(JudgeContext);
  if (!context) {
    throw new Error("useJudge는 JudgeProvider 안에서만 쓸 수 있어요");
  }
  return context;
}
