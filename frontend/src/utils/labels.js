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
