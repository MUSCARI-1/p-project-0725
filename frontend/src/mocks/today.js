// GET /api/me/today 목업. 화면 단계라 API를 아직 연결하지 않았다.
// 응답 모양은 backend/README.md의 "GET /api/me/today"를 따른다. API를 연결할 때 api.js만 바꾸면 이 파일은 지운다.
//
// 개발 서버에서 주소 뒤에 붙여 상태를 바꿔 볼 수 있다 (예: /home?today=loading)
//   today=loading | profile | empty | error  (없으면 정상)
//   new=empty  (나에게 맞는 새 정책 0건)

const pick = (id, name, org, category, days_left, eligibility, reason) => ({
  policy_id: id,
  name,
  operating_org: org,
  category,
  days_left,
  eligibility,
  reasons: [reason],
});

const PICKS = [
  pick("mock-1", "[정책명] 청년 월세 지원", "[운영 기관]", "주거", 12, "eligible", {
    condition: "나이·거주지·소득",
    result: "met",
    detail: "조건 충족",
  }),
  pick("mock-2", "[정책명] 청년 구직 활동 지원", "[운영 기관]", "일자리", 5, "check_needed", {
    condition: "알바 소득",
    result: "unknown",
    detail: "포함 여부 확인 필요",
  }),
  pick("mock-3", "[정책명] 청년 자격증 응시료 지원", "[운영 기관]", "교육", 20, "eligible", {
    condition: "나이·거주지·취업 상태",
    result: "met",
    detail: "조건 충족",
  }),
  pick("mock-4", "[정책명] 청년 교통비 지원", "[운영 기관]", "금융·복지·문화", null, "eligible", {
    condition: "나이",
    result: "met",
    detail: "조건 충족",
  }),
];

const newPolicy = (id, name, category) => ({
  policy_id: id,
  name,
  category,
  apply_period: "2026-12-01 ~ 2026-12-31",
  days_left: 19,
});

const NEW_RESULTS = [
  newPolicy("mock-n1", "[정책명] 청년 마음건강 지원", "금융·복지·문화"),
  newPolicy("mock-n2", "[정책명] 청년 교통비 지원", "금융·복지·문화"),
  newPolicy("mock-n3", "[정책명] 청년 창업 공간 지원", "일자리"),
];

function readState() {
  if (!import.meta.env.DEV) return {};
  const params = new URLSearchParams(window.location.search);
  return { today: params.get("today"), isNewEmpty: params.get("new") === "empty" };
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchTodayMock() {
  const { today, isNewEmpty } = readState();
  if (today === "loading") return new Promise(() => {});
  await wait(300);
  if (today === "error") throw new Error("today mock error");

  const newResults = isNewEmpty ? [] : NEW_RESULTS;
  const response = {
    status: "ok",
    message: "",
    basis: { type: "keywords", text: "최근 관심 '월세·주거비' 기준" },
    picks: PICKS,
    new_for_me: { days: 30, total: newResults.length, results: newResults },
  };
  if (today === "profile") {
    return {
      ...response,
      status: "profile_needed",
      basis: null,
      picks: [],
      new_for_me: { days: 30, total: 0, results: [] },
    };
  }
  if (today === "empty") {
    return { ...response, basis: { type: "profile", text: "내 조건 기준" }, picks: [] };
  }
  return response;
}
