// 서비스 홈 1단계(화면만)용 고정값. Figma에 적힌 표시 그대로이며, API 연결(2단계)에서 걷어낸다.
// 실제 금액·날짜·숫자는 넣지 않는다.

export const SAMPLE_POLICY_COUNT = "[N]";

export const SAMPLE_CATEGORY_COUNTS = {
  일자리: "[N]",
  주거: "[N]",
  교육: "[N]",
  "금융·복지·문화": "[N]",
  "참여·기반": "[N]",
};

// 마감 임박: dday는 화면에 보이는 문구 그대로
export const SAMPLE_DEADLINE_POLICIES = [
  {
    id: "sample-deadline-1",
    name: "[정책명] 청년 월세 지원",
    org: "[운영 기관]",
    category: "주거",
    support: "[지원 내용 요약]",
    dday: "마감 D-12",
  },
  {
    id: "sample-deadline-2",
    name: "[정책명] 청년 구직 활동 지원",
    org: "[운영 기관]",
    category: "일자리",
    support: "[지원 내용 요약]",
    dday: "마감 D-5",
  },
  {
    id: "sample-deadline-3",
    name: "[정책명] 청년 자격증 응시료 지원",
    org: "[운영 기관]",
    category: "교육",
    support: "[지원 내용 요약]",
    dday: "마감 D-20",
  },
];

// 최근 등록: period는 화면에 보이는 문구 그대로
export const SAMPLE_RECENT_POLICIES = [
  {
    id: "sample-recent-1",
    name: "[정책명] 청년 마음건강 지원",
    category: "금융·복지·문화",
    period: "신청 기간 [기간]",
  },
  {
    id: "sample-recent-2",
    name: "[정책명] 청년 교통비 지원",
    category: "금융·복지·문화",
    period: "신청 기간 [기간]",
  },
  {
    id: "sample-recent-3",
    name: "[정책명] 청년 창업 공간 지원",
    category: "일자리",
    period: "신청 기간 [기간]",
  },
];
