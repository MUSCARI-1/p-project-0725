// 검색 결과 1단계(화면만)용 고정값. Figma에 적힌 표시 그대로이며, API 연결(2단계)에서 걷어낸다.
// 실제 금액·날짜·숫자는 넣지 않는다.

export const SAMPLE_QUERY = "청년 월세";

export const SAMPLE_RESULT_COUNT = "[N]";

// daysLeft: Figma에 보이는 D-12, D-20, 상시(null)
export const SAMPLE_RESULTS = [
  {
    id: "sample-result-1",
    category: "주거",
    daysLeft: 12,
    name: "[정책명] 청년 월세 지원",
    summary: "무주택 청년의 월세 부담을 덜어 주는 정책이에요. [지원 내용 요약]",
    org: "[운영 기관]",
    period: "신청 기간 [기간]",
  },
  {
    id: "sample-result-2",
    category: "주거",
    daysLeft: 20,
    name: "[정책명] 청년 월세 특별지원",
    summary: "부모와 떨어져 사는 청년에게 월세를 지원해요. [지원 내용 요약]",
    org: "[운영 기관]",
    period: "신청 기간 [기간]",
  },
  {
    id: "sample-result-3",
    category: "금융·복지·문화",
    daysLeft: null,
    name: "[정책명] 청년 월세 대출 이자 지원",
    summary: "월세 보증금 대출의 이자 일부를 지원해요. [지원 내용 요약]",
    org: "[운영 기관]",
    period: "상시 신청",
  },
];

export const SAMPLE_RECENT_SEARCHES = ["청년 월세", "구직 활동", "자격증 응시료"];
