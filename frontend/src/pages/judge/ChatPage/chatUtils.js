// 소득 금액 찾기는 조건 입력 화면과 같이 쓰므로 utils/income.js에 둔다
export { detectIncome } from "../../../utils/income";

// 정책을 골랐을 때 / 안 골랐을 때 추천 질문
export const POLICY_SUGGESTIONS = [
  "신청 기간은 언제예요?",
  "필요한 서류는요?",
  "다른 정책과 같이 받을 수 있나요?",
];

export const GENERAL_SUGGESTIONS = [
  "월세 지원 정책 뭐 있어요?",
  "알바하면서 받을 수 있는 지원은요?",
  "취업 준비 중인데 받을 수 있는 지원은요?",
];

// 같은 정책·같은 문장의 근거는 한 번만
export function uniqueSources(sources = []) {
  const seen = new Set();
  return sources.filter((source) => {
    const key = `${source.policy_id}|${source.text}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// 상담 이어 하기: 정책별 대화를 이 탭(sessionStorage)에 남긴다
// { last: "정책ID" | "general", threads: { [정책ID | "general"]: messages[] }, names: { [정책ID]: 정책 이름 } }
const CHAT_STORE_KEY = "1934.chat";
const MAX_MESSAGES = 40; // 한 대화에서 남길 최대 개수
const MAX_THREADS = 10; // 남길 정책 대화 수

export const GENERAL_THREAD = "general";

function readStore() {
  try {
    const value = JSON.parse(sessionStorage.getItem(CHAT_STORE_KEY));
    return value && typeof value === "object" && value.threads
      ? { names: {}, ...value }
      : { last: null, threads: {}, names: {} };
  } catch {
    return { last: null, threads: {}, names: {} };
  }
}

function writeStore(store) {
  try {
    sessionStorage.setItem(CHAT_STORE_KEY, JSON.stringify(store));
  } catch {
    // 저장이 막혀 있어도 이번 화면에서는 대화가 유지된다
  }
}

export function loadThread(key) {
  return readStore().threads[key] ?? [];
}

export function lastThreadKey() {
  return readStore().last;
}

export function saveThread(key, messages, name) {
  const store = readStore();
  const threads = { ...store.threads };
  const names = { ...store.names };
  if (name) names[key] = name;
  delete threads[key];
  if (messages.length) {
    // 대화가 있는 정책만, 최근에 쓴 순서로 남긴다
    threads[key] = messages.slice(-MAX_MESSAGES);
  }
  const keys = Object.keys(threads);
  keys.slice(0, Math.max(0, keys.length - MAX_THREADS)).forEach((k) => {
    delete threads[k];
  });
  Object.keys(names).forEach((k) => {
    if (!threads[k] && k !== key) delete names[k];
  });
  writeStore({ last: key, threads, names });
}

// 대화가 남아 있는 정책 상담, 최근 것부터
export function recentPolicyThreads() {
  const { threads, names } = readStore();
  return Object.keys(threads)
    .filter((key) => key !== GENERAL_THREAD && threads[key].length > 0)
    .reverse()
    .map((policyId) => ({
      policyId,
      name: names[policyId] ?? "이름 없는 정책",
      count: threads[policyId].filter((m) => m.role === "user").length,
    }));
}
