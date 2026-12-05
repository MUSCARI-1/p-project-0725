import { ExternalLink } from "lucide-react";
import styles from "./SourceQuote.module.css";

// 판단에 쓴 공고 원문 문장을 표시하는 상자
// highlights: 원문 중 근거가 된 문장들 (원문 안에서 찾아 강조)
export default function SourceQuote({
  title = "공고 원문",
  note = "표시된 문장이 판단 근거예요",
  text,
  highlights = [],
  url,
  linkLabel = "운영 기관 공고 페이지에서 보기",
  className,
}) {
  return (
    <section
      className={[styles.box, className].filter(Boolean).join(" ")}
      aria-label={title}
    >
      <div className={styles.head}>
        <h3 className={styles.title}>{title}</h3>
        {highlights.length > 0 && <p className={styles.note}>{note}</p>}
      </div>
      {text && (
        <blockquote className={styles.quote}>
          {splitByHighlights(text, highlights).map((part, index) =>
            part.isHighlight ? (
              <mark key={index} className={styles.mark}>
                {part.text}
              </mark>
            ) : (
              <span key={index}>{part.text}</span>
            ),
          )}
        </blockquote>
      )}
      {url && (
        <a
          className={styles.link}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {linkLabel}
          <ExternalLink aria-hidden="true" />
          <span className={styles.srOnly}>(새 창)</span>
        </a>
      )}
    </section>
  );
}

function splitByHighlights(text, highlights) {
  const targets = highlights.filter(Boolean);
  if (targets.length === 0) return [{ text, isHighlight: false }];

  const escaped = targets.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(`(${escaped.join("|")})`, "g");
  return text
    .split(pattern)
    .filter((part) => part !== "")
    .map((part) => ({ text: part, isHighlight: targets.includes(part) }));
}
