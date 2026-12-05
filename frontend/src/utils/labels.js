// 화면에 보이는 문구를 한 곳에서 관리한다

export const FOOTER_NOTICE =
  "1934 · 데이터 출처: 온통청년 청년정책 API(한국고용정보원) · AI 판정은 참고용이며 최종 자격은 운영 기관 공고에서 확인하세요";

// 서비스 소개(랜딩, /) 문구. Figma 「00 서비스 소개 (랜딩)」 그대로
export const LANDING = {
  // /api/meta를 못 받았을 때 보여 주는 정책 수 (100 단위로 반올림한 값)
  policyCountDefault: 4000,
  approxCount: (formattedCount) => `약 ${formattedCount}건`,
  hero: {
    badge: "만 19~34세 청년을 위한 정책 가이드",
    // accent: true인 조각만 강조색
    titleLines: [
      [
        { text: "19", accent: true },
        { text: "세부터 " },
        { text: "34", accent: true },
        { text: "세까지," },
      ],
      [{ text: "나에게 맞는 청년정책을" }],
      [{ text: "찾고 신청까지 한 번에" }],
    ],
    descriptionLines: [
      "1934는 내 상황을 문장으로 쓰면 신청 가능한 정책을 찾아 주고,",
      "왜 가능한지 근거까지 보여 주는 청년정책 AI 가이드예요.",
    ],
    primary: "내 상황 입력하고 시작하기",
    secondary: "어떻게 찾아 주나요?",
    note: "로그인 없이도 자격 판정까지 이용할 수 있어요",
  },
  // 첫 화면 오른쪽 예시 카드
  preview: {
    situationLabel: "내 상황",
    situation:
      "서울 사는 26살이고 졸업 후 구직 중이에요. 주 2회 알바를 하고 있어요.",
    conditionLabel: "AI가 이해한 조건",
    conditions: ["구직 중", "대학 졸업", "일자리", "알바"],
    dday: "마감 D-12",
    policyName: "[정책명] 청년 월세 지원",
    reasons: [
      "나이 19~39세 조건 충족",
      "서울 거주 조건 충족",
      "소득 기준 충족",
    ],
    evidence: "근거 · “[공고문의 소득 기준 문장]”",
    floatEvidence: "원문 근거 확인",
    floatAlarm: "마감 7일 전 알림",
  },
  // 판정 결과 배지
  eligibility: {
    eligible: "가능",
    check: "확인 필요",
    ineligible: "불가",
  },
  meaning: {
    eyebrow: "이름에 담긴 뜻",
    title: "1934, 19세부터 34세까지",
    startNumber: "19",
    startCaption: "만 19세부터",
    rangeCaption: "청년기본법이 정한 청년",
    endNumber: "34",
    endCaption: "만 34세까지",
    descriptionLines: [
      "1934는 만 19세부터 34세까지, 청년을 위한 서비스예요.",
      "나에게 맞는 정책을 알아보고 신청까지 할 수 있도록 돕는다는 뜻을 담았어요.",
    ],
    note: "정책마다 나이 기준은 달라요(예: 만 39세까지). 1934가 정책별 조건을 하나하나 확인해 드려요.",
    categoriesLead: "일자리부터 주거, 교육, 생활까지 청년의 삶 전반을 함께 살펴요",
    categories: ["일자리", "주거", "교육", "금융·복지·문화", "참여·기반"],
  },
  problem: {
    eyebrow: "왜 1934일까요?",
    titleLines: ["청년정책은 많은데,", "내가 받을 수 있는 정책은 찾기 어려워요"],
    cards: [
      {
        key: "many",
        // 정책 수가 들어가는 카드라 문구를 함수로 둠 (인자는 "약 4,000건")
        big: (count) => count,
        title: "정책이 너무 많아요",
        description: (count) =>
          `온통청년에 등록된 청년정책만 ${count}이에요. 하나씩 읽고 비교하기 어려워요.`,
      },
      {
        key: "different",
        big: "제각각",
        title: "조건이 정책마다 달라요",
        description:
          "나이 · 거주지 · 소득 · 취업 상태 기준이 공고마다 달라서 헷갈려요.",
      },
      {
        key: "deadline",
        big: "D-day",
        title: "신청 기간을 놓치기 쉬워요",
        description:
          "마감일을 정책마다 따로 챙기다 보면 신청 시기를 놓치기 쉬워요.",
      },
    ],
  },
  steps: {
    eyebrow: "이렇게 찾아 드려요",
    title: "문장 하나로 시작해서 신청까지",
    items: [
      {
        key: "write",
        title: "내 상황을 문장으로",
        description:
          "나이 · 사는 곳 · 지금 상황을 편하게 적어 주세요. AI가 조건을 정리해요.",
        screen: "조건 입력",
      },
      {
        key: "judge",
        title: "규칙 + AI로 자격 판정",
        description:
          "코드값 조건은 규칙으로, 서술형 조건은 정책 원문을 근거로 AI가 판정해요.",
        screen: "자격 판정",
      },
      {
        key: "result",
        title: "근거와 함께 결과 확인",
        description:
          "가능 · 확인 필요 · 불가와 함께 판단 근거가 된 원문 문장을 보여 드려요.",
        screen: "추천 결과",
      },
      {
        key: "apply",
        title: "신청까지 안내",
        description: "서류 체크리스트와 마감 알림으로 신청을 놓치지 않게 도와요.",
        screen: "정책 상세 · 알림",
      },
    ],
  },
  features: {
    eyebrow: "1934만의 특징",
    title: "결과만이 아니라, 이유까지 알려 드려요",
    reasonLead: "[공고문 앞부분 문장].",
    reasonQuote: "[공고문의 연령 조건 문장]",
    question: "알바 소득도 포함돼요?",
    alarmToggle: "마감 알림",
    alarmDays: ["7일 전", "3일 전", "1일 전"],
    items: [
      {
        key: "reason",
        title: "판단 근거를 함께 보여 줘요",
        description:
          "정책 원문에서 판단의 근거가 된 문장을 표시해 드려요. 결과를 믿을 수 있는지 직접 확인할 수 있어요.",
      },
      {
        key: "check",
        title: "애매하면 ‘확인 필요’로 알려 줘요",
        description:
          "판단하기 어려운 조건은 솔직하게 알려 드려요. 정보를 더 알려 주시면 다시 판정해요.",
      },
      {
        key: "chat",
        title: "궁금한 건 AI에게 바로 물어봐요",
        description:
          "정책 원문을 근거로 답하는 AI 상담으로 내 상황에 맞는지 확인해요.",
      },
      {
        key: "alarm",
        title: "마감 전에 알려 드려요",
        description:
          "저장한 정책의 신청 마감이 다가오면 7일 · 3일 · 1일 전에 알려 드려요.",
      },
    ],
  },
  data: {
    eyebrow: "믿을 수 있는 데이터",
    title: "공공데이터 온통청년 청년정책 API(한국고용정보원) 기반",
    description:
      "1934는 온통청년의 청년정책 정보를 바탕으로 판정해요. AI 판정은 참고용이며, 최종 자격은 각 운영 기관의 공고에서 확인할 수 있어요.",
    countCaption: "청년정책 데이터",
  },
  start: {
    titleLines: ["지금 내 상황으로", "받을 수 있는 정책을 확인해 보세요"],
    description: "로그인 없이도 자격 판정까지 이용할 수 있어요",
    button: "내 상황 입력하고 시작하기",
    illustrationAlt: "노트북으로 정책을 찾아보는 청년과 정책 카드, 알림 아이콘",
  },
};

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
