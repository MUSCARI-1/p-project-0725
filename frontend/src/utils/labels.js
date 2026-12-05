// 화면에 보이는 문구를 한 곳에서 관리한다

export const FOOTER_NOTICE =
  "1934 · 데이터 출처: 온통청년 청년정책 API(한국고용정보원) · AI 판정은 참고용이며 최종 자격은 운영 기관 공고에서 확인하세요";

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
      "저장 · 마감 알림 · 맞춤 추천은",
      "로그인 후 이용할 수 있어요",
    ],
    saved: "저장한 정책",
    deadline: "마감 임박",
    loginButton: "로그인",
    noAccount: "계정이 없나요?",
    signup: "회원가입",
    mobileNote: "로그인 없이도 자격 판정까지 이용할 수 있어요 ·",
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
    saveNotice: "로그인 후 이용할 수 있어요",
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
