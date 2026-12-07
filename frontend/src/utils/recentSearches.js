// 최근 검색어를 브라우저(localStorage)에 저장한다. 백엔드 API가 생기면 이 파일만 바꾸면 된다.
// 저장소를 못 쓰는 환경(시크릿 모드, 용량 초과 등)에서도 화면이 깨지지 않게 모든 접근을 try/catch로 감싼다.

const STORAGE_KEY = "1934.recentSearches";
export const MAX_RECENT_SEARCHES = 8;

const EMPTY = [];
let cachedRaw = null;
let cachedList = EMPTY;
// 저장소에 쓰지 못할 때도 이번 방문 동안은 목록이 동작하도록 메모리에 둔다
let memoryList = null;
const listeners = new Set();

function readRaw() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function parse(raw) {
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value)
      ? value.filter((item) => typeof item === "string" && item).slice(0, MAX_RECENT_SEARCHES)
      : EMPTY;
  } catch {
    return EMPTY;
  }
}

// useSyncExternalStore용: 내용이 같으면 같은 배열을 돌려줘야 다시 그려지지 않는다
export function getRecentSearches() {
  if (memoryList) return memoryList;
  const raw = readRaw();
  if (raw === null) return EMPTY;
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedList = parse(raw);
  }
  return cachedList;
}

function save(list) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    memoryList = null;
  } catch {
    memoryList = list;
  }
  listeners.forEach((listener) => listener());
}

// 같은 검색어는 중복 없이 맨 앞으로, 최대 개수를 넘으면 오래된 것부터 버린다
export function addRecentSearch(term) {
  const trimmed = (term ?? "").trim();
  if (!trimmed) return;
  const next = [trimmed, ...getRecentSearches().filter((item) => item !== trimmed)];
  save(next.slice(0, MAX_RECENT_SEARCHES));
}

export function removeRecentSearch(term) {
  save(getRecentSearches().filter((item) => item !== term));
}

export function subscribeRecentSearches(listener) {
  listeners.add(listener);
  // 다른 탭에서 바뀐 경우도 반영
  const onStorage = (event) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
