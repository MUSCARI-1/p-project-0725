// 화면에 보이는 문구를 한 곳에서 관리한다

export const FOOTER_NOTICE =
  "1934 · 데이터 출처: 온통청년 청년정책 API(한국고용정보원) · AI 판정은 참고용이며 최종 자격은 운영 기관 공고에서 확인하세요";

// 헤더의 로그인·로그아웃 버튼 (웹·모바일 공통)
export const HEADER = { login: "로그인", logout: "로그아웃" };

// 서비스 홈(/home) 문구
export const HOME = {
  // 영역별 불러오기 상태
  state: {
    loading: "불러오는 중이에요",
    errorDescription: "잠시 후 다시 시도해 주세요.",
    retry: "다시 시도",
  },
  hero: {
    // 건수를 아직 모를 때(불러오는 중, 오류)는 숫자 없이 보여 줌
    eyebrow: (count) =>
      count === undefined || count === null
        ? "온통청년 청년정책 기반"
        : `온통청년 청년정책 ${count}건 기반`,
    titleLines: ["지금 내 상황에 맞는", "청년정책을 찾아보세요."],
    inputLabel: "내 상황을 문장으로",
    inputPlaceholder:
      "나이, 거주지역, 소득, 재직 여부 등 현재 상황을 자유롭게 알려주세요.",
    quickPhrases: ["대학생이에요", "자취 중이에요", "창업 준비 중"],
    submit: "정책 찾기",
  },
  login: {
    leadTop: "로그인 없이도",
    leadStrong: "자격 판정",
    leadRest: "까지 이용할 수 있어요",
    descriptionLines: [
      "저장 · 마감 확인 · 맞춤 추천은",
      "로그인 후 이용할 수 있어요",
    ],
    saved: "저장한 정책",
    deadline: "마감 임박",
    loginButton: "로그인",
    noAccount: "계정이 없나요?",
    signup: "회원가입",
    mobileNote: "로그인 없이도 자격 판정까지 이용할 수 있어요",
  },
  // 로그인 상태의 오른쪽 카드
  member: {
    cardLabel: "내 계정",
    greetingPrefix: "안녕하세요, ",
    greetingSuffix: "님",
    greetingNoName: "안녕하세요!",
    leadSecond: "오늘도 내게 맞는 정책을 확인해 보세요",
    descriptionLines: [
      "저장한 정책과 마감 임박 정책을",
      "한곳에서 확인할 수 있어요",
    ],
    saved: "저장한 정책",
    deadline: "마감 임박",
    count: (n) => `${n.toLocaleString("ko-KR")}건`,
    mypage: "마이페이지",
    linksLabel: "계정 메뉴",
    profile: "내 정보 수정",
    logout: "로그아웃",
  },
  categories: {
    title: "분야별로 찾기",
    // key는 GET /api/meta의 category_counts 키와 같다
    items: [
      { key: "일자리", tagline: "취업·창업 지원받기" },
      { key: "주거", tagline: "주거비 부담 덜기" },
      { key: "교육", tagline: "전문 역량 키우기" },
      { key: "금융·복지·문화", tagline: "생활·자산 키우기" },
      { key: "참여·기반", tagline: "청년 권리 지키기" },
    ],
    count: (count) => `${count}건`,
    empty: {
      title: "분야별 정책 수가 없어요",
      description: "정책 데이터가 아직 준비되지 않았어요.",
    },
  },
  deadline: {
    title: "마감 임박 정책",
    description: "곧 신청이 마감되는 정책이에요",
    more: "더 보기",
    // dday 문구 앞에 붙임: "마감 D-12". 상시·마감은 그대로 보여 줌
    ddayPrefix: "마감 ",
    empty: {
      title: "마감이 임박한 정책이 없어요",
      description: "지금은 곧 마감되는 정책이 없어요.",
    },
  },
  // 로그인 후 "최근 등록된 정책" 자리의 "나에게 맞는 새 정책" (목록 모양은 같다)
  newForMe: {
    title: "나에게 맞는 새 정책",
    summary: (days, total) =>
      `최근 ${days}일 · 내 조건 기준 ${total.toLocaleString("ko-KR")}건`,
    empty: (days) => `최근 ${days}일 동안 내 조건에 맞는 새 정책이 없어요`,
  },
  // 로그인 후 "오늘의 추천 정책" (피그마 01-1, 상태는 01-2)
  today: {
    title: "오늘의 추천 정책",
    loading: "내 조건에 맞는 정책을 고르고 있어요",
    profileNeeded: {
      title: "생년월일을 입력하면 오늘의 추천을 받을 수 있어요",
      description: "추천은 내 정보에 저장된 조건으로 골라요. 생년월일만 있으면 바로 시작해요.",
      primary: "내 정보 입력하기",
      secondary: "조건 입력으로 찾기",
    },
    empty: {
      title: "오늘은 내 조건에 맞는 추천이 없어요",
      description: "조건을 바꿔 다시 찾거나, AI 상담에서 내 상황을 물어보세요.",
      primary: "조건 수정",
      secondary: "AI에게 물어보기",
    },
    error: {
      title: "오늘의 추천을 불러오지 못했어요",
      description: "잠시 후 다시 시도해 주세요. 홈의 다른 정보는 그대로 볼 수 있어요.",
    },
  },
  ai: {
    title: "AI에게 이런 것도 물어볼 수 있어요",
    more: "AI 상담 시작",
    exampleLabel: "AI 상담 예시",
    examples: [
      {
        question: "알바 소득도 포함돼요?",
        answer: "정책 원문의 소득 기준 조항을 근거로 답해요",
      },
      {
        question: "휴학생도 신청할 수 있나요?",
        answer: "재학 · 휴학 조건이 적힌 문장을 찾아 보여 줘요",
      },
      {
        question: "졸업 유예 중이면 재학생인가요?",
        answer: "공고의 재학생 정의를 근거로 판단해요",
      },
    ],
  },
  recent: {
    title: "최근 등록된 정책",
    more: "전체 보기",
    newBadge: "NEW",
    periodPrefix: "신청 기간 ",
    empty: {
      title: "최근 등록된 정책이 없어요",
      description: "새로 올라온 정책이 아직 없어요.",
    },
  },
};

// 검색 결과(/search) 문구
export const SEARCH = {
  // ‘검색어’ 검색 결과 N건
  titleLead: (query) => `‘${query}’ 검색 결과`,
  // 검색어 없이 들어온 경우 (분야만 고른 경우 / 아무것도 없는 경우)
  titleCategory: (category) => `${category} 분야 정책`,
  titleAll: "전체 정책",
  count: (count) => `${count}건`,
  description: "정책 이름과 키워드에 검색어가 들어간 정책이에요.",
  categoryGroup: "분야 선택",
  all: "전체",
  sort: {
    label: "정렬",
    deadline: "마감 임박순",
    registered: "최근 등록순",
    updated: "최근 수정순",
  },
  card: {
    detail: "상세 보기",
    save: (name) => `${name} 저장`,
    unsave: (name) => `${name} 저장 취소`,
    saveFailed: "저장하지 못했어요. 다시 시도해 주세요",
    unsaveFailed: "저장을 해제하지 못했어요. 다시 시도해 주세요",
    ddayPrefix: "마감 ",
    periodPrefix: "신청 기간 ",
    periodAlways: "상시 신청",
  },
  state: {
    emptyTitle: "조건에 맞는 정책을 찾지 못했어요",
    emptyDescription: "검색어나 분야를 바꾸거나, AI 상담에서 내 상황을 물어보세요.",
    more: "더 보기",
    moreError: "다음 정책을 불러오지 못했어요.",
    moreRetry: "다시 시도",
  },
  check: {
    title: "신청할 수 있는지 궁금하다면",
    description:
      "내 상황을 입력하면 이 정책들의 신청 가능 여부를 근거와 함께 알려 드려요.",
    button: "내 조건으로 확인하기",
  },
  recent: {
    title: "최근 검색어",
    remove: (term) => `${term} 지우기`,
  },
};

// 서비스 소개(랜딩, /) 문구. Figma 「00 서비스 소개 (랜딩)」 그대로
// 로그인 유도 팝업 (LoginPromptModal)
export const LOGIN_PROMPT = {
  save: {
    title: "로그인하고 저장해 보세요",
    description: "관심 정책을 저장하면 마이페이지에서 마감까지 남은 일수를 볼 수 있어요.",
  },
  alarm: {
    title: "로그인하고 알림 받아 보세요",
    description: "마감이 다가오면 미리 알려 드려요.",
  },
  login: "로그인",
  signup: "회원가입",
  later: "다음에 할게요",
};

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
    floatAlarm: "마감 D-7 확인",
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
        description: "제출 서류는 체크리스트로, 마감까지 남은 기간은 D-day로 보여 드려요.",
        screen: "정책 상세 · 마감",
      },
    ],
  },
  features: {
    eyebrow: "1934만의 특징",
    title: "결과만이 아니라, 이유까지 알려 드려요",
    reasonLead: "[공고문 앞부분 문장].",
    reasonQuote: "[공고문의 연령 조건 문장]",
    question: "알바 소득도 포함돼요?",
    alarmToggle: "마감 임박",
    alarmDays: ["D-30", "D-7", "D-1"],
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
        title: "마감까지 남은 일수를 보여 드려요",
        description:
          "저장한 정책의 신청 마감까지 며칠 남았는지 마이페이지에서 한눈에 볼 수 있어요.",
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
    illustrationAlt: "노트북으로 정책을 찾아보는 청년과 정책 카드, 시계 아이콘",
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

// 오류 화면(ErrorPage)
export const ERROR_PAGE = {
  title: "정책 정보를 불러오지 못했어요",
  description:
    "일시적인 오류일 수 있어요. 입력한 조건은 그대로 남아 있으니 잠시 후 다시 시도해 주세요.",
  retry: "다시 시도",
  home: "홈으로",
  helpTitle: "이런 경우 확인해 보세요",
  helpItems: [
    "인터넷 연결이 불안정하지 않은지 확인해 주세요",
    "온통청년 API 점검 시간에는 정책 정보를 불러올 수 없어요",
    "문제가 계속되면 아래 오류 코드와 함께 문의해 주세요",
  ],
  codeLabel: "오류 코드",
};

// 404 화면 버튼
export const NOT_FOUND = {
  home: "홈으로",
  back: "이전 화면",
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

// 로그인(/login), 회원가입(/signup)
export const AUTH = {
  login: {
    title: "로그인",
    description: "저장한 정책과 마감 임박 정책을 이어서 확인하세요",
    email: { label: "이메일", placeholder: "이메일을 입력해 주세요" },
    password: { label: "비밀번호", placeholder: "비밀번호를 입력해 주세요" },
    submit: "로그인",
    switchPrompt: "계정이 없나요?",
    switchLink: "회원가입",
  },
  signup: {
    title: "회원가입",
    description: "가입하면 저장 · 마감 확인 · 맞춤 추천을 이용할 수 있어요",
    email: {
      label: "이메일",
      placeholder: "example@email.com",
      helper: "로그인할 때 사용하는 이메일이에요",
    },
    password: {
      label: "비밀번호",
      placeholder: "비밀번호를 입력해 주세요",
      helper: "8자 이상 입력해 주세요",
    },
    passwordConfirm: {
      label: "비밀번호 확인",
      placeholder: "비밀번호를 한 번 더 입력해 주세요",
    },
    nickname: {
      label: "닉네임 (선택)",
      placeholder: "화면에 표시할 이름을 입력해 주세요",
      helper: "홈과 마이페이지에서 입력한 이름으로 표시돼요",
    },
    submit: "가입하기",
    switchPrompt: "이미 계정이 있나요?",
    switchLink: "로그인",
  },
  // 입력 검사 오류 (브라우저에서 바로 확인할 수 있는 것)
  errors: {
    emailRequired: "이메일을 입력해 주세요",
    emailInvalid: "이메일 형식이 올바르지 않아요",
    passwordRequired: "비밀번호를 입력해 주세요",
    passwordTooShort: "비밀번호는 8자 이상이어야 해요",
    passwordConfirmRequired: "비밀번호를 한 번 더 입력해 주세요",
    passwordMismatch: "비밀번호가 서로 달라요",
  },
  // 서버 응답으로 보여 줄 오류
  serverErrors: {
    loginFailed: "이메일 또는 비밀번호가 맞지 않아요. 다시 확인해 주세요.",
    emailTaken: "이미 가입된 이메일이에요",
    tooManyRequests: "잠시 후 다시 시도해 주세요",
    // 그 밖의 오류, 서버에 연결하지 못했을 때
    common: "처리하지 못했어요. 잠시 후 다시 시도해 주세요.",
  },
};

// 화면을 옮길 때 한 번만 보여 주는 안내 (FlashNotice). 키는 navigate의 state.flash에 넘긴다
export const FLASH = {
  expired: "로그인 시간이 지났어요. 다시 로그인해 주세요.",
  withdrawn: "탈퇴가 완료됐어요",
  close: "안내 닫기",
};

// 마이페이지 (/mypage/saved, /mypage/alerts, /mypage/profile)
export const MYPAGE = {
  title: "마이페이지",
  state: {
    loading: "불러오는 중이에요",
    errorTitle: "정보를 불러오지 못했어요",
    errorDescription: "잠시 후 다시 시도해 주세요.",
    retry: "다시 시도",
  },
  errors: {
    common: "처리하지 못했어요. 잠시 후 다시 시도해 주세요.",
    removeFailed: "저장을 해제하지 못했어요. 잠시 후 다시 시도해 주세요.",
    saveFailed: "저장하지 못했어요. 잠시 후 다시 시도해 주세요.",
    withdrawFailed: "탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요.",
  },
  nameSuffix: "님",
  menuLabel: "마이페이지 메뉴",
  summary: { saved: "저장한 정책", alerts: "마감 임박" },
  menu: {
    saved: "저장한 정책",
    alerts: "마감 임박",
    profile: "내 정보 수정",
  },
  saved: {
    title: "저장한 정책",
    count: (count) => `${count}개`,
    emptyTitle: "저장한 정책이 없어요",
    emptyDescription: "마음에 드는 정책을 저장해 두면 여기에서 마감일과 함께 모아 볼 수 있어요.",
    emptyAction: "정책 찾으러 가기",
  },
  deadline: {
    title: "마감 임박",
    count: (count) => `${count}개`,
    notice: (days) =>
      `${days}일 안에 마감되는 저장 정책이에요. 신청 마감이 가까운 순서로 보여 드려요. 알림은 보내지 않아요.`,
    emptyTitle: (days) => `${days}일 안에 마감되는 저장 정책이 없어요`,
    emptyDescription: "저장한 정책 중 신청 마감이 가까운 정책이 여기에 나와요.",
    deadlineDate: "마감일",
  },
  profile: {
    title: "내 정보 수정",
    account: "계정 정보",
    email: { label: "이메일", helper: "이메일은 바꿀 수 없어요" },
    nickname: { label: "닉네임", helper: "닉네임은 바꿀 수 없어요", placeholder: "설정하지 않았어요" },
    conditions: {
      title: "저장된 내 조건",
      editLink: "조건 수정 ›",
      description: "오늘의 추천 정책과 판정에 사용돼요",
      empty: "아직 저장된 조건이 없어요",
      listLabel: "저장된 내 조건",
    },
    birth: {
      label: "생년월일",
      placeholder: "YYYY. MM. DD",
      helper: "만 나이로 바꿔서 추천과 판정에 사용해요. 아래 조건의 나이에도 반영돼요.",
      save: "저장",
      saved: "저장했어요",
      errors: {
        required: "생년월일을 입력해 주세요",
        invalid: "생년월일을 1999. 05. 12처럼 입력해 주세요",
        future: "오늘 이후 날짜는 입력할 수 없어요",
      },
    },
    chips: {
      age: (age) => `${age}세`,
      income: (amount) => `연소득 ${amount}만 원`,
      incomeEstimated: (amount) => `추정 연소득 ${amount}만 원`,
    },
    withdraw: "회원 탈퇴",
  },
  withdraw: {
    title: "정말 탈퇴할까요?",
    description:
      "저장한 정책과 내 조건이 모두 지워지고\n되돌릴 수 없어요.\n계속하려면 비밀번호를 입력해 주세요.",
    password: { label: "비밀번호", placeholder: "비밀번호를 입력해 주세요" },
    cancel: "취소",
    confirm: "탈퇴하기",
  },
};
