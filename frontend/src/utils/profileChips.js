import { JOB_STATUS, MYPAGE } from "./labels.js";
import { formatCount } from "./format.js";

// 생년월일("YYYY-MM-DD") → 만 나이. 형식이 아니면 null
export function getAge(birthDate, today = new Date()) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate ?? "");
  if (!match) return null;
  const [, year, month, day] = match.map(Number);
  let age = today.getFullYear() - year;
  const hadBirthday =
    today.getMonth() + 1 > month ||
    (today.getMonth() + 1 === month && today.getDate() >= day);
  if (!hadBirthday) age -= 1;
  return age >= 0 ? age : null;
}

// GET /api/me의 profile → 조건 칩 [{ key, label }]. 값이 없는 항목은 칩을 만들지 않는다
// 월 소득으로 입력한 값은 income_is_estimated가 true라서 '추정'을 붙인다
export function buildProfileChips(profile, today = new Date()) {
  if (!profile) return [];
  const { chips } = MYPAGE.profile;
  const items = [];

  const age = getAge(profile.birth_date, today);
  if (age !== null) items.push({ key: "age", label: chips.age(age) });

  if (profile.region_name) {
    // "서울특별시 은평구" → "서울 은평구"
    const label = profile.region_name.replace(/^(\S{2})\S*\s/, "$1 ");
    items.push({ key: "region", label });
  }

  const job = JOB_STATUS[profile.job_status];
  if (job) items.push({ key: "job", label: job });

  if (typeof profile.annual_income === "number") {
    const amount = formatCount(profile.annual_income);
    items.push({
      key: "income",
      label: profile.income_is_estimated
        ? chips.incomeEstimated(amount)
        : chips.income(amount),
    });
  }
  return items;
}
