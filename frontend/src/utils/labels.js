// 화면에 보이는 문구를 한 곳에서 관리한다

export const FOOTER_NOTICE =
  "1934 · 데이터 출처: 온통청년 청년정책 API(한국고용정보원) · AI 판정은 참고용이며 최종 자격은 운영 기관 공고에서 확인하세요";

// 상태 안내(StatePanel) 기본 문구
export const STATE_PANEL = {
  error: {
    title: "정보를 불러오지 못했어요",
    description: "잠시 후 다시 시도해 주세요. 입력한 조건은 그대로 남아 있어요.",
  },
  empty: {
    title: "조건에 맞는 정책을 찾지 못했어요",
    description: "조건을 조금 바꾸거나, AI 상담에서 내 상황을 물어보세요.",
  },
  notFound: {
    title: "페이지를 찾을 수 없어요",
    description:
      "주소가 잘못되었거나 삭제된 페이지예요. 아래 버튼으로 이동해 주세요.",
  },
};

// 판정 결과 (eligibility)
export const ELIGIBILITY = {
  eligible: "가능",
  check_needed: "확인 필요",
  ineligible: "불가",
};

// 판단 근거 한 줄의 결과 (reasons[].result)
export const REASON_RESULT = {
  met: "충족",
  unknown: "확인 필요",
  unmet: "미충족",
};

// 백엔드 enum → 화면 문구 (GET /api/meta 값 기준)
export const JOB_STATUS = {
  employed: "재직",
  unemployed: "구직 중",
  self_employed: "자영업",
  startup: "창업 준비",
  etc: "기타",
};

export const EDUCATION = {
  high_school: "고졸",
  university_enrolled: "재학",
  university_graduated: "졸업",
  etc: "기타",
};

// 조건 칩·요약처럼 앞뒤 맥락 없이 보일 때
export const EDUCATION_SHORT = {
  high_school: "고졸",
  university_enrolled: "대학 재학",
  university_graduated: "대학 졸업",
  etc: "학력 기타",
};

export const MARITAL_STATUS = {
  single: "미혼",
  married: "기혼",
};

export const CATEGORIES = ["일자리", "주거", "교육", "금융·복지·문화", "참여·기반"];

// 소득 입력 안내 문구
export const INCOME_HELPER = {
  month: "월로 입력하면 12개월을 곱한 '추정 연소득'으로 판정해요.",
  year: "",
  unknown: "소득 조건은 '확인 필요'로 판정해요.",
};
