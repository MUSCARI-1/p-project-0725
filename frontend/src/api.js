import { fetchAlertSettings, storeAlertSettings } from "./mocks/alertSettings.js";

// 비워두면 개발 중에는 vite proxy를 쓴다. 배포 때 백엔드 주소를 넣는다.
const BASE = import.meta.env.VITE_API_BASE ?? "";

// 실패하면 Error를 던진다. message는 화면에 그대로 보여 줄 수 있는 문장이고,
// 화면이 오류를 구분해야 할 때는 아래 속성을 쓴다.
//   status     HTTP 상태 코드 (서버에 닿지 못한 네트워크 오류는 없음)
//   code       백엔드 에러 코드 (body.error: UNAUTHORIZED, EMAIL_TAKEN, TOO_MANY_REQUESTS ...)
//              네트워크 오류는 "NETWORK_ERROR"
//   retryAfter Retry-After 헤더(초). 429일 때 몇 초 뒤에 다시 되는지. 없으면 undefined
// options.token을 주면 Authorization: Bearer 헤더를 붙인다.
async function request(path, { token, headers, ...options } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
  } catch (error) {
    // 서버가 꺼져 있거나 인터넷이 끊긴 경우. 요청을 직접 취소한 경우(AbortError)는 그대로 둔다
    if (error.name !== "AbortError") error.code = "NETWORK_ERROR";
    throw error;
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(body.message || `요청 실패 (${res.status})`);
    error.status = res.status;
    error.code = body.error;
    const retryAfter = Number(res.headers.get("Retry-After"));
    if (Number.isFinite(retryAfter) && res.headers.get("Retry-After")) {
      error.retryAfter = retryAfter;
    }
    throw error;
  }
  return body;
}

export const getMeta = () => request("/api/meta");

export const getRegions = () => request("/api/regions");

export const recommend = (profile) =>
  request("/api/recommend", { method: "POST", body: JSON.stringify(profile) });

export const getPolicy = (policyId) => request(`/api/policies/${encodeURIComponent(policyId)}`);

export const searchPolicies = (params = {}) =>
  request(`/api/policies?${new URLSearchParams(params)}`);

// region_code: 사용자가 조건 입력에서 고른 시군구 코드. 있으면 그 지역 정책을 먼저 찾아 답한다.
// history: 최근 대화 (최대 20개)
export const chat = ({ question, policy_id, region_code, history = [] }) =>
  request("/api/chat", {
    method: "POST",
    body: JSON.stringify({
      question,
      policy_id: policy_id || undefined,
      region_code: region_code || undefined,
      history: history.slice(-20),
    }),
  });

// 회원. 성공하면 { token, user: { id, email, nickname } }
// nickname은 선택이라 비어 있으면 보내지 않는다 (서버는 빈 닉네임으로 저장)
export const signup = ({ email, password, nickname }) =>
  request("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password, nickname: nickname || undefined }),
  });

export const login = ({ email, password }) =>
  request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const getMe = (token) => request("/api/me", { token });

// 바꿀 항목만 보낸다 (data는 GET /api/me의 profile과 같은 모양)
export const updateMe = (token, data) =>
  request("/api/me", { method: "PATCH", token, body: JSON.stringify(data) });

// 관심 정책 (모두 토큰 필요). 응답은 { total, page, size, results[] }
// results[]는 GET /api/policies 목록과 같은 모양에 days_left, favorited_at이 더해진다.
// 마감이 지난 정책도 목록에 남는다 (apply_status: closed, days_left 음수)
export const getFavorites = (token, { page, size } = {}) => {
  const params = new URLSearchParams();
  if (page) params.set("page", page);
  if (size) params.set("size", size);
  const query = params.toString();
  return request(`/api/me/favorites${query ? `?${query}` : ""}`, { token });
};

// 본문 없음. 이미 저장된 걸 또 저장하거나 없는 걸 또 해제해도 오류가 아니다
export const addFavorite = (token, policyId) =>
  request(`/api/me/favorites/${encodeURIComponent(policyId)}`, { method: "PUT", token });

export const removeFavorite = (token, policyId) =>
  request(`/api/me/favorites/${encodeURIComponent(policyId)}`, { method: "DELETE", token });

// 회원 탈퇴. 비밀번호가 틀리면 401이 아니라 400(INVALID_REQUEST)이다
export const deleteMe = (token, password) =>
  request("/api/me", { method: "DELETE", token, body: JSON.stringify({ password }) });

// 마감 알림 설정. 백엔드 API가 아직 없어서 mocks/alertSettings.js의 목업을 돌려준다
// (실제 알림은 발송되지 않는다). API가 생기면 이 두 함수만 request()로 바꾼다.
export const getAlertSettings = () => fetchAlertSettings();

export const saveAlertSettings = (data) => storeAlertSettings(data);
