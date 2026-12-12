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
// { last: "정책ID" | "general", threads: { [정책ID | "general"]: messages[] }, names: { [정책ID]: 정책 이름 },
//   sessions: { [정책ID | "general"]: 서버에 저장 중인 대화 번호 } }
const CHAT_STORE_KEY = "1934.chat";
const MAX_MESSAGES = 40; // 한 대화에서 남길 최대 개수
const MAX_THREADS = 10; // 남길 정책 대화 수

export const GENERAL_THREAD = "general";

function readStore() {
  try {
    const value = JSON.parse(sessionStorage.getItem(CHAT_STORE_KEY));
    return value && typeof value === "object" && value.threads
      ? { names: {}, sessions: {}, ...value }
      : { last: null, threads: {}, names: {}, sessions: {} };
  } catch {
    return { last: null, threads: {}, names: {}, sessions: {} };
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
  writeStore({ ...store, last: key, threads, names });
}

// 이 탭에 남은 대화 목록 (정책 없이 묻기 포함), 최근 것부터
// title: 정책 이름, 정책 없이 물은 대화는 첫 질문
export function localThreads() {
  const { threads, names } = readStore();
  return Object.keys(threads)
    .filter((key) => threads[key].length > 0)
    .reverse()
    .map((key) => {
      const questions = threads[key].filter((m) => m.role === "user");
      return {
        key,
        title:
          key === GENERAL_THREAD
            ? (questions[0]?.content ?? "정책 없이 묻기")
            : (names[key] ?? "이름 없는 정책"),
        isGeneral: key === GENERAL_THREAD,
        count: questions.length,
      };
    });
}

// 이 탭의 대화 하나를 지운다
export function deleteThread(key) {
  const store = readStore();
  const threads = { ...store.threads };
  const sessions = { ...store.sessions };
  delete threads[key];
  delete sessions[key];
  writeStore({ ...store, threads, sessions });
}

// ----- 서버에 저장되는 대화 (대화 저장에 동의한 회원) -----

// 이 탭의 대화가 이어 쓰는 서버 대화 번호. 없으면 다음 질문 때 새 대화로 저장된다
export function threadSessionId(key) {
  return readStore().sessions[key] ?? null;
}

export function setThreadSession(key, sessionId) {
  const store = readStore();
  const sessions = { ...store.sessions };
  if (sessionId) sessions[key] = sessionId;
  else delete sessions[key];
  writeStore({ ...store, sessions });
}

// 서버에서 불러온 대화로 이 탭의 대화를 바꾼다
export function replaceThread(key, messages, sessionId, name) {
  saveThread(key, messages, name);
  setThreadSession(key, sessionId);
}

// 동의를 끄면 서버 대화가 모두 지워지므로 번호도 비운다
export function clearThreadSessions() {
  const store = readStore();
  writeStore({ ...store, sessions: {} });
}

// 서버 대화 목록에는 어떤 정책의 상담이었는지가 없어서, 이 기기에 따로 적어 둔다.
// 대화를 다시 열 때 그 정책 화면으로 이어 가기 위해서다. (다른 기기에서는 정책 없이 묻기로 열린다)
// { [대화 번호]: { policyId, name } }
const SESSION_POLICY_KEY = "1934.chat.sessionPolicy";
const MAX_SESSION_POLICIES = 50;

function readSessionPolicies() {
  try {
    const value = JSON.parse(localStorage.getItem(SESSION_POLICY_KEY));
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

function writeSessionPolicies(map) {
  try {
    const keys = Object.keys(map);
    keys
      .slice(0, Math.max(0, keys.length - MAX_SESSION_POLICIES))
      .forEach((k) => {
        delete map[k];
      });
    localStorage.setItem(SESSION_POLICY_KEY, JSON.stringify(map));
  } catch {
    // 저장이 막혀 있으면 다시 열 때 정책 없이 묻기로 열린다
  }
}

export function sessionPolicy(sessionId) {
  return readSessionPolicies()[sessionId] ?? null;
}

export function rememberSessionPolicy(sessionId, policyId, name) {
  if (!sessionId || !policyId) return;
  const map = readSessionPolicies();
  delete map[sessionId];
  map[sessionId] = { policyId, name: name ?? null };
  writeSessionPolicies(map);
}

export function forgetSessionPolicy(sessionId) {
  const map = readSessionPolicies();
  if (sessionId === undefined) {
    writeSessionPolicies({});
    return;
  }
  delete map[sessionId];
  writeSessionPolicies(map);
}
