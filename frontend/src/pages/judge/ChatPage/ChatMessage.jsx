import { Link } from "react-router-dom";
import { ArrowRight, RotateCcw } from "lucide-react";
import EligibilityBadge from "../../../components/policy/EligibilityBadge";
import { uniqueSources } from "./chatUtils.js";
import { tidyQuote } from "../../../utils/format";
import styles from "./ChatMessage.module.css";

// 대화 한 줄. role: user | assistant | error | typing
export default function ChatMessage({ message, showLabel = true, onRetry }) {
  if (message.role === "user") {
    return (
      <li className={`${styles.row} ${styles.userRow}`}>
        <p className={`${styles.bubble} ${styles.user}`}>
          <span className={styles.srOnly}>내 질문: </span>
          {message.content}
        </p>
      </li>
    );
  }

  if (message.role === "typing") {
    return (
      <li className={styles.row} aria-live="polite">
        {showLabel && <AssistantLabel />}
        <p className={`${styles.bubble} ${styles.assistant} ${styles.typing}`}>
          <span className={styles.srOnly}>답변을 준비하고 있어요</span>
          <span className={styles.dot} aria-hidden="true" />
          <span className={styles.dot} aria-hidden="true" />
          <span className={styles.dot} aria-hidden="true" />
        </p>
      </li>
    );
  }

  if (message.role === "error") {
    return (
      <li className={styles.row} role="alert">
        <div className={`${styles.bubble} ${styles.errorBubble}`}>
          <p className={styles.errorText}>
            답변을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.
          </p>
          {onRetry && (
            <button type="button" className={styles.retry} onClick={onRetry}>
              <RotateCcw aria-hidden="true" />
              다시 보내기
            </button>
          )}
        </div>
      </li>
    );
  }

  const sources = uniqueSources(message.sources);

  return (
    <li className={styles.row}>
      {showLabel && <AssistantLabel />}
      <div className={styles.assistantGroup}>
        <div className={`${styles.bubble} ${styles.assistant}`}>
          <p className={styles.answer}>{message.content}</p>

          {/* 모바일: 원문·판정 변경을 말풍선 안에 */}
          {sources.length > 0 && (
            <div className={`${styles.inlineExtra} ${styles.mobileOnly}`}>
              {sources.map((source, index) => (
                <SourceLine key={index} source={source} compact />
              ))}
            </div>
          )}
          {message.judgeChange && (
            <div className={`${styles.inlineExtra} ${styles.mobileOnly}`}>
              <JudgeChange change={message.judgeChange} compact />
            </div>
          )}
        </div>

        {/* 웹: 원문·판정 변경을 말풍선 아래 별도 상자로 */}
        {sources.map((source, index) => (
          <div key={index} className={`${styles.sourceBox} ${styles.webOnly}`}>
            <SourceLine source={source} />
          </div>
        ))}
        {message.judgeChange && (
          <div className={`${styles.changeBox} ${styles.webOnly}`}>
            <JudgeChange change={message.judgeChange} />
          </div>
        )}
      </div>
    </li>
  );
}

function AssistantLabel() {
  return (
    <p className={styles.label}>
      <span className={styles.avatar} aria-hidden="true">
        AI
      </span>
      1934 상담
    </p>
  );
}

function SourceLine({ source, compact = false }) {
  return (
    <figure className={compact ? styles.sourceCompact : styles.source}>
      <figcaption className={styles.sourceTitle}>
        참고한 원문{source.name ? ` · ${source.name}` : ""}
        {compact && source.text && (
          <span className={styles.sourceTextInline}> · “{tidyQuote(source.text)}”</span>
        )}
      </figcaption>
      {!compact && source.text && (
        <blockquote className={styles.sourceText}>“{tidyQuote(source.text)}”</blockquote>
      )}
      {source.url && (
        <a
          className={styles.sourceLink}
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          공고 원문 보기
          <span className={styles.srOnly}> (새 창)</span>
        </a>
      )}
    </figure>
  );
}

function JudgeChange({ change, compact = false }) {
  return (
    <p className={styles.change}>
      <EligibilityBadge value={change.from} />
      <ArrowRight className={styles.arrow} aria-hidden="true" />
      <span className={styles.srOnly}>에서</span>
      <EligibilityBadge value={change.to} />
      <span className={styles.srOnly}>로</span>
      {!compact && (
        <strong className={styles.changeText}>판정이 바뀌었어요</strong>
      )}
      <Link to="/results" className={styles.changeLink}>
        추천 결과에 반영됨
      </Link>
    </p>
  );
}
