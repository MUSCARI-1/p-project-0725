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
//   sessions: { [정책ID | "general"]: 서버에 저장 중인 대화 번호 },
//   archived: [{ id, key, name, messages, sessionId }] "대화 새로 시작" 전에 하던 대화 (최근 것 먼저) }
const CHAT_STORE_KEY = "1934.chat";
const MAX_MESSAGES = 40; // 한 대화에서 남길 최대 개수
const MAX_THREADS = 10; // 남길 정책 대화 수
const MAX_ARCHIVED = 10; // "대화 새로 시작"으로 넘긴 대화를 남길 수

export const GENERAL_THREAD = "general";

function readStore() {
  try {
    const value = JSON.parse(sessionStorage.getItem(CHAT_STORE_KEY));
    return value && typeof value === "object" && value.threads
      ? { names: {}, sessions: {}, archived: [], ...value }
      : { last: null, threads: {}, names: {}, sessions: {}, archived: [] };
  } catch {
    return { last: null, threads: {}, names: {}, sessions: {}, archived: [] };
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

// 목록 제목은 첫 질문으로 한다. 같은 정책을 여러 번 상담해도 구분되게 하고, 정책 이름은 policyName으로 따로 보여 준다
function threadTitle(messages) {
  return messages.find((m) => m.role === "user")?.content ?? "새 대화";
}

const questionCount = (messages) =>
  messages.filter((m) => m.role === "user").length;

// 이 탭에 남은 대화 목록 (정책 없이 묻기, "대화 새로 시작" 전에 하던 대화 포함), 최근 것부터
// title: 첫 질문, policyName: 정책 상담이면 정책 이름
// 지금 이어 하는 대화는 key, 넘겨 둔 대화는 archiveId로 구분한다
export function localThreads() {
  const { threads, names, archived } = readStore();
  const current = Object.keys(threads)
    .filter((key) => threads[key].length > 0)
    .reverse()
    .map((key) => ({
      key,
      title: threadTitle(threads[key]),
      policyName: key === GENERAL_THREAD ? null : (names[key] ?? null),
      isGeneral: key === GENERAL_THREAD,
      count: questionCount(threads[key]),
    }));
  const old = archived.map((item) => ({
    key: item.key,
    archiveId: item.id,
    title: threadTitle(item.messages),
    policyName: item.key === GENERAL_THREAD ? null : (item.name ?? null),
    isGeneral: item.key === GENERAL_THREAD,
    count: questionCount(item.messages),
  }));
  return [...current, ...old];
}

// "대화 새로 시작": 하던 대화를 목록에 남겨 두고 이 정책의 대화를 비운다
export function archiveThread(key) {
  const store = readStore();
  const messages = store.threads[key] ?? [];
  if (!messages.length) return;
  const item = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    key,
    name: store.names[key] ?? null,
    messages,
    sessionId: store.sessions[key] ?? null,
  };
  const threads = { ...store.threads };
  const sessions = { ...store.sessions };
  delete threads[key];
  delete sessions[key];
  writeStore({
    ...store,
    threads,
    sessions,
    archived: [item, ...store.archived].slice(0, MAX_ARCHIVED),
  });
}

// 넘겨 둔 대화를 다시 연다. 그 정책에서 하던 대화가 있으면 그 대화를 대신 넘겨 둔다
export function restoreArchived(archiveId) {
  const store = readStore();
  const item = store.archived.find((a) => a.id === archiveId);
  if (!item) return null;
  writeStore({
    ...store,
    archived: store.archived.filter((a) => a.id !== archiveId),
  });
  archiveThread(item.key);
  replaceThread(item.key, item.messages, item.sessionId, item.name);
  return item.key;
}

// 이 탭의 대화 하나를 지운다
export function deleteThread(key, archiveId) {
  const store = readStore();
  if (archiveId) {
    writeStore({
      ...store,
      archived: store.archived.filter((a) => a.id !== archiveId),
    });
    return;
  }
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
  writeStore({
    ...store,
    sessions: {},
    archived: store.archived.map((a) => ({ ...a, sessionId: null })),
  });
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
