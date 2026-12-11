// 화면 이동 주소를 한 곳에 모은다

export const ROUTES = {
  home: "/home",
  find: "/find",
  chat: "/chat",
  login: "/login",
  signup: "/signup",
  mypageSaved: "/mypage/saved",
  mypageAlerts: "/mypage/alerts",
  mypageProfile: "/mypage/profile",
  policy: (policyId) => `/policies/${encodeURIComponent(policyId)}`,
  search: "/search",
  searchByCategory: (category) =>
    `/search?${new URLSearchParams({ category })}`,
  searchByQuery: (query) => `/search?${new URLSearchParams({ q: query })}`,
  searchByDeadline: "/search?sort=deadline",
  searchByRegistered: "/search?sort=registered",
};
