// 화면 확인용 고정 샘플. API를 연결하면 이 파일은 지운다.
// 모양은 백엔드 응답과 같다 (GET /api/me, GET /api/me/favorites)

export const SAMPLE_USER = {
  id: 1,
  email: "user@example.com",
  nickname: "진서",
  profile: {
    birth_date: "1999-05-12",
    region_code: "11380",
    region_name: "서울특별시 은평구",
    job_status: "unemployed",
    annual_income: 3600,
    income_is_estimated: true,
  },
};

export const SAMPLE_SAVED = [
  {
    policy_id: "sample-1",
    name: "청년 구직 활동 지원",
    category: "일자리",
    operating_org: "고용노동부",
    apply_period: "2026-01-01 ~ 2026-12-16",
    days_left: 5,
  },
  {
    policy_id: "sample-2",
    name: "청년 월세 지원",
    category: "주거",
    operating_org: "국토교통부",
    apply_period: "2026-02-01 ~ 2026-12-23",
    days_left: 12,
  },
  {
    policy_id: "sample-3",
    name: "청년 자격증 응시료 지원",
    category: "교육",
    operating_org: "교육부",
    apply_period: "2026-03-01 ~ 2026-12-31",
    days_left: 20,
  },
];

// 마감 알림: 정책 + 알림 시점(며칠 전) + 켜짐 여부
export const SAMPLE_ALERTS = [
  {
    policy: SAMPLE_SAVED[0],
    deadline: "2026-12-16",
    timings: [7, 3],
    enabled: true,
  },
  {
    policy: SAMPLE_SAVED[1],
    deadline: "2026-12-23",
    timings: [7, 3, 1],
    enabled: true,
  },
  {
    policy: SAMPLE_SAVED[2],
    deadline: "2026-12-31",
    timings: [3],
    enabled: true,
  },
];
