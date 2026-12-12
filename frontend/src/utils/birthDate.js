// 생년월일 입력("1999. 05. 12", "1999-05-12", "19990512") ↔ 서버 값("1999-05-12")

const pad = (value) => String(value).padStart(2, "0");

// 서버 값 → 화면에 보이는 값. 값이 없으면 빈 문자열
export function toDisplayBirth(birthDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate ?? "");
  return match ? `${match[1]}. ${match[2]}. ${match[3]}` : "";
}

// 입력 → { value: "YYYY-MM-DD" } 또는 { error: "required" | "invalid" | "future" }
export function parseBirthInput(input, today = new Date()) {
  const text = (input ?? "").trim();
  if (!text) return { error: "required" };

  let parts = /^(\d{4})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})\s*\.?$/.exec(
    text,
  );
  if (!parts && /^\d{8}$/.test(text)) {
    parts = [text, text.slice(0, 4), text.slice(4, 6), text.slice(6, 8)];
  }
  if (!parts) return { error: "invalid" };

  const [year, month, day] = [
    Number(parts[1]),
    Number(parts[2]),
    Number(parts[3]),
  ];
  const date = new Date(year, month - 1, day);
  const isRealDate =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day;
  if (!isRealDate || year < 1900) return { error: "invalid" };

  const todayStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  if (date > todayStart) return { error: "future" };

  return { value: `${year}-${pad(month)}-${pad(day)}` };
}
