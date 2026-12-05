import { detectIncome } from "./income";

// "내 상황을 문장으로"에서 조건을 미리 찾아 입력칸을 채운다.
// 화면에서 바로 보여 주려고 규칙(정규식)으로만 찾는다. 판정에 쓰는 값은 사용자가 아래 칸에서 확인한 값이다.
// 백엔드는 같은 문장을 message로 받아 AI로 한 번 더 이해한다(결과 화면의 understood).

const SIDO_ALIASES = {
  서울: "서울특별시",
  부산: "부산광역시",
  대구: "대구광역시",
  인천: "인천광역시",
  광주: "광주광역시",
  대전: "대전광역시",
  울산: "울산광역시",
  세종: "세종특별자치시",
  경기: "경기도",
  강원: "강원특별자치도",
  충북: "충청북도",
  충남: "충청남도",
  전북: "전북특별자치도",
  전남: "전라남도",
  경북: "경상북도",
  경남: "경상남도",
  제주: "제주특별자치도",
};

const JOB_PATTERNS = [
  ["unemployed", /구직|취준|취업\s*준비|미취업|무직|백수|일자리\s*(를\s*)?찾/],
  ["startup", /창업/],
  ["self_employed", /자영업|가게를?\s*(운영|하)|사업자/],
  ["employed", /재직|직장인|회사\s*(에\s*)?다니|정규직|계약직|근무\s*중/],
];

const EDUCATION_PATTERNS = [
  ["high_school", /고졸|고등학교\s*졸업/],
  ["university_enrolled", /재학|휴학|대학생|대학교?\s*다니/],
  ["university_graduated", /졸업/],
];

const MARITAL_PATTERNS = [
  ["married", /기혼|결혼했|신혼|배우자|남편|아내/],
  ["single", /미혼|싱글|결혼\s*(을\s*)?안/],
];

function firstMatch(patterns, text) {
  const found = patterns.find(([, pattern]) => pattern.test(text));
  return found ? found[0] : null;
}

// regions: GET /api/regions의 regions 배열
function findRegion(text, regions) {
  if (!regions?.length) return { sido: null, regionCode: null };

  // 시도: 정식 이름 또는 줄임말("서울")
  let sido =
    regions.find((r) => text.includes(r.name)) ??
    regions.find((r) => {
      const alias = Object.keys(SIDO_ALIASES).find(
        (key) => SIDO_ALIASES[key] === r.name,
      );
      return alias && text.includes(alias);
    }) ??
    null;

  // 시군구: 이름 그대로 또는 "은평" 처럼 끝 글자를 뺀 이름(두 글자 이상일 때만)
  const matches = (name) => {
    if (text.includes(name)) return true;
    const short = name.replace(/(시|군|구)$/, "");
    return (
      short.length >= 2 && new RegExp(`${short}(에|에서|\\s|$)`).test(text)
    );
  };
  const pool = sido ? [sido] : regions;
  for (const r of pool) {
    const sigungu = r.sigungu.find((s) => matches(s.name));
    if (sigungu) return { sido: r.code, regionCode: sigungu.code };
  }
  return { sido: sido?.code ?? null, regionCode: null };
}

export function parseSentence(text, regions) {
  const value = (text ?? "").trim();
  if (!value) return {};

  const ageMatch = value.match(/(?:만\s*)?(\d{2})\s*(?:살|세)/);
  const { sido, regionCode } = findRegion(value, regions);

  return {
    age: ageMatch ? ageMatch[1] : null,
    sido,
    regionCode,
    jobStatus: firstMatch(JOB_PATTERNS, value),
    education: firstMatch(EDUCATION_PATTERNS, value),
    maritalStatus: firstMatch(MARITAL_PATTERNS, value),
    income: detectIncome(value),
  };
}
