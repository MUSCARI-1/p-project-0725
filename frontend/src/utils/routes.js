// 화면 이동 주소를 한 곳에 모은다

export const ROUTES = {
  find: "/find",
  chat: "/chat",
  login: "/login",
  signup: "/signup",
  policy: (policyId) => `/policies/${encodeURIComponent(policyId)}`,
  searchByCategory: (category) =>
    `/search?${new URLSearchParams({ category })}`,
  searchByDeadline: "/search?sort=deadline",
  searchByRegistered: "/search?sort=registered",
};
