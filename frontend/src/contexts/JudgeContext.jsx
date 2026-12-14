import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuth } from "./AuthContext.jsx";

// 판정 흐름(조건 입력 → 추천 결과 → 정책 상세 → AI 상담)이 함께 쓰는 상태
// - conditions: 추천 요청 바디와 같은 모양 (age, region_code, annual_income ...)
// - results: 마지막 추천 결과 목록 (백엔드 results[] 그대로)
// - meta: 결과의 total, understood(AI가 이해한 조건), requestKey
// 새로 고침해도 남도록 sessionStorage에 둔다. 탭을 닫으면 사라진다(개인정보를 오래 남기지 않음).
const STORAGE_KEY = "1934.judge";

const JudgeContext = createContext(null);

const EMPTY_STATE = { conditions: null, results: [], meta: null };

// 로그아웃하거나 다른 계정으로 바뀌면 함께 지우는 값 (판정 흐름 화면, 최근 검색어, 서류 체크리스트)
// (같은 컴퓨터를 다른 사람이 쓸 때 앞사람의 조건·대화가 보이지 않게)
const SESSION_KEYS = ["1934.chat", "1934.results.view"];
const LOCAL_KEYS = ["1934.chat.sessionPolicy", "1934.recentSearches"];
// 정책 상세의 제출 서류 체크리스트 (정책마다 1934.documents.<정책ID>)
const LOCAL_PREFIXES = ["1934.documents."];

function clearSavedFlow() {
  try {
    SESSION_KEYS.forEach((key) => sessionStorage.removeItem(key));
    LOCAL_KEYS.forEach((key) => localStorage.removeItem(key));
    Object.keys(localStorage)
      .filter((key) => LOCAL_PREFIXES.some((prefix) => key.startsWith(prefix)))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // 저장 공간이 막혀 있으면 지울 것도 없다
  }
}

function load() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

export function JudgeProvider({ children }) {
  const [state, setState] = useState(() => ({ ...EMPTY_STATE, ...load() }));

  // 로그인했던 사람이 로그아웃하거나(토큰 만료 포함) 다른 계정으로 바뀌면 조건·결과·상담 기록을 비운다.
  // 로그인하지 않고 입력하던 값은 로그인해도 그대로 이어서 쓴다.
  const { user, isAuthLoading } = useAuth();
  const userId = user?.id ?? null;
  const prevUserIdRef = useRef(null);
  useEffect(() => {
    if (isAuthLoading) return;
    const prev = prevUserIdRef.current;
    prevUserIdRef.current = userId;
    if (prev !== null && prev !== userId) {
      clearSavedFlow();
      setState(EMPTY_STATE);
    }
  }, [userId, isAuthLoading]);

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
