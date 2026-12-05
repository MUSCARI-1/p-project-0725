// 화면에 보이는 문구를 한 곳에서 관리한다

export const FOOTER_NOTICE =
  "1934 · 데이터 출처: 온통청년 청년정책 API(한국고용정보원) · AI 판정은 참고용이며 최종 자격은 운영 기관 공고에서 확인하세요";

// 서비스 홈(/home) 문구
export const HOME = {
  hero: {
    eyebrow: (count) => `온통청년 청년정책 ${count}건 기반`,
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
  },
  deadline: {
    title: "마감 임박 정책",
    description: "곧 신청이 마감되는 정책이에요",
    more: "더 보기",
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
