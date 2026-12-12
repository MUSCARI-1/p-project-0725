import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import Button from "../../../components/ui/Button";
import Checkbox from "../../../components/ui/Checkbox";
import LoginPromptModal from "../../../components/ui/LoginPromptModal";
import StatePanel from "../../../components/ui/StatePanel";
import EligibilityBadge from "../../../components/policy/EligibilityBadge";
import ReasonItem from "../../../components/policy/ReasonItem";
import SourceQuote from "../../../components/policy/SourceQuote";
import { getPolicy } from "../../../api";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import { useJudge } from "../../../contexts/JudgeContext";
import useFavoriteIds from "../../../hooks/useFavoriteIds.js";
import useSessionExpired from "../../../hooks/useSessionExpired.js";
import { getDday } from "../../../utils/dday";
import { formatIncome } from "../../../utils/income";
import { REASON_RESULT } from "../../../utils/labels";
import styles from "./PolicyDetailPage.module.css";

// "해당 없음", "-" 처럼 내용이 없는 문장은 보여 주지 않는다
const TRIVIAL =
  /^\s*(-|없음|해당\s*없음|해당사항\s*없음|제한\s*없음|제한없음|공고문\s*(참조|참고|확인))?\s*$/;
const meaningful = (text) => Boolean(text) && !TRIVIAL.test(text);

const CHECKLIST_KEY = (policyId) => `1934.documents.${policyId}`;

function loadChecked(policyId) {
  try {
    return JSON.parse(localStorage.getItem(CHECKLIST_KEY(policyId))) ?? [];
  } catch {
    return [];
  }
}

function saveChecked(policyId, checked) {
  try {
    localStorage.setItem(CHECKLIST_KEY(policyId), JSON.stringify(checked));
  } catch {
    // 저장이 막혀 있어도 이번 화면에서는 체크가 유지된다
  }
}

// 판정 결과가 없을 때(검색으로 들어온 경우) 보여 줄 자격 조건 목록
function conditionLines(detail) {
  const c = detail.conditions ?? {};
  const lines = [];
  if (c.min_age || c.max_age) {
    const range = [c.min_age && `${c.min_age}세`, c.max_age && `${c.max_age}세`]
      .filter(Boolean)
      .join(" ~ ");
    lines.push({ label: "나이", text: range });
  }
  if (meaningful(c.marital)) lines.push({ label: "혼인", text: c.marital });
  const job = (c.job ?? []).filter(meaningful);
  if (job.length) lines.push({ label: "취업 상태", text: job.join(", ") });
  const education = (c.education ?? []).filter(meaningful);
  if (education.length)
    lines.push({ label: "학력", text: education.join(", ") });
  if (meaningful(c.income_text))
    lines.push({ label: "소득", text: c.income_text });
  if (meaningful(c.extra_qualification))
    lines.push({ label: "추가 자격", text: c.extra_qualification });
  if (meaningful(c.excluded_targets))
    lines.push({ label: "제외 대상", text: c.excluded_targets });
  return lines;
}

export default function PolicyDetailPage() {
  const { policyId } = useParams();
  const navigate = useNavigate();
  const { results, conditions } = useJudge();

  // 추천 결과에서 들어왔으면 판정·근거를 같이 보여 준다
  const judged = useMemo(
    () => results.find((r) => r.policy_id === policyId) ?? null,
    [results, policyId],
  );

  const [detail, setDetail] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | done | error | notFound
  const [checked, setChecked] = useState(() => loadChecked(policyId));
  // 관심 정책 저장: 로그인했으면 바로 저장·해제, 아니면 로그인 안내 팝업
  const { isAuthLoading } = useAuth();
  const { isLoggedIn, isSaved, toggle } = useFavoriteIds();
  const handleExpired = useSessionExpired();
  const [isLoginPromptOpen, setIsLoginPromptOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState("");
  const saved = isSaved(policyId);

  const handleSave = async () => {
    if (!isLoggedIn) {
      setIsLoginPromptOpen(true);
      return;
    }
    if (isSaving) return;
    setSaveNotice("");
    setIsSaving(true);
    try {
      await toggle(policyId);
    } catch (error) {
      // 로그인이 풀렸으면 로그인 화면으로 보낸다 (로그인하면 이 화면으로 돌아온다)
      if (!handleExpired(error)) {
        setSaveNotice(
          saved
            ? "저장을 해제하지 못했어요. 다시 시도해 주세요."
            : "저장하지 못했어요. 다시 시도해 주세요.",
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    let isActive = true;
    setStatus("loading");
    setChecked(loadChecked(policyId));
    getPolicy(policyId)
      .then((body) => {
        if (!isActive) return;
        setDetail(body);
        setStatus("done");
      })
      .catch((err) => {
        if (!isActive) return;
        setStatus(/404|찾을 수 없/.test(err.message) ? "notFound" : "error");
      });
    return () => {
      isActive = false;
    };
  }, [policyId]);

  useEffect(() => {
    if (detail?.name) document.title = `${detail.name} | 1934`;
  }, [detail]);

  const toggleDocument = (name, isChecked) => {
    setChecked((prev) => {
      const next = isChecked
        ? [...new Set([...prev, name])]
        : prev.filter((d) => d !== name);
      saveChecked(policyId, next);
      return next;
    });
  };

  const backLink = judged ? (
    <Link to="/results" className={styles.back}>
      <ArrowLeft aria-hidden="true" />
      추천 결과로
    </Link>
  ) : (
    <button type="button" className={styles.back} onClick={() => navigate(-1)}>
      <ArrowLeft aria-hidden="true" />
      이전으로
    </button>
  );

  if (status === "loading") {
    return (
      <PageLayout activeMenu="results">
        <PageContainer className={styles.page}>
          {backLink}
          <div className={styles.loading} role="status" aria-live="polite">
            <span className={`${styles.skeleton} ${styles.skeletonTag}`} />
            <span className={`${styles.skeleton} ${styles.skeletonTitle}`} />
            <span className={`${styles.skeleton} ${styles.skeletonBlock}`} />
            <span className={styles.srOnly}>정책 정보를 불러오는 중이에요</span>
          </div>
        </PageContainer>
      </PageLayout>
    );
  }

  if (status !== "done") {
    return (
      <PageLayout activeMenu="results">
        <PageContainer className={styles.page}>
          {backLink}
          <div className={styles.state}>
            <StatePanel
              kind={status === "notFound" ? "notFound" : "error"}
              title={
                status === "notFound" ? "정책을 찾을 수 없어요" : undefined
              }
              description={
                status === "notFound"
                  ? "지원이 끝났거나 주소가 바뀐 정책일 수 있어요."
                  : undefined
              }
              actions={
                <Button
                  as={Link}
                  to={judged ? "/results" : "/home"}
                  variant="secondary"
                >
                  {judged ? "추천 결과로" : "홈으로"}
                </Button>
              }
            />
          </div>
        </PageContainer>
      </PageLayout>
    );
  }

  const policy = { ...detail, ...(judged ?? {}) };
  const dday = getDday(policy.days_left);
  const applyUrl = policy.apply_url || policy.ref_url || detail.ref_url2;
  const documents =
    (judged?.documents?.length ? judged.documents : detail.documents) ?? [];
  const hasDocuments =
    documents.length > 0 &&
    !(documents.length === 1 && !meaningful(documents[0]));
  const readyCount = documents.filter((d) => checked.includes(d)).length;
  const conditionList = judged ? [] : conditionLines(detail);

  // 공고 원문: 설명·지원 내용·자격 문장을 이어 붙이고, AI가 근거로 쓴 문장을 표시한다
  const c = detail.conditions ?? {};
  const originalParts = [
    detail.summary,
    detail.support,
    c.income_text,
    c.extra_qualification,
    c.excluded_targets,
  ].filter(meaningful);
  const sourceText = judged?.source_text?.trim();
  if (sourceText && !originalParts.some((part) => part.includes(sourceText))) {
    originalParts.push(sourceText);
  }
  const original = originalParts.join(" ");

  // 소득 근거 줄에는 내가 보낸 소득을 같이 보여 준다
  const reasonDetail = (reason) => {
    if (reason.condition === "소득" && conditions?.income_input) {
      return `내 소득 · ${formatIncome(conditions.income_input)} · ${reason.detail}`;
    }
    return reason.detail;
  };

  const applyRows = [
    { label: "신청 기간", value: policy.apply_period || "상시 모집" },
    policy.days_left !== null &&
      policy.days_left !== undefined && {
        label: "마감까지",
        value:
          policy.days_left < 0
            ? "마감"
            : `D-${policy.days_left === 0 ? "day" : policy.days_left}`,
        tone: dday.tone,
      },
    meaningful(detail.apply_method) && {
      label: "신청 방법",
      value: detail.apply_method,
    },
  ].filter(Boolean);

  return (
    <PageLayout activeMenu="results">
      <PageContainer className={styles.page}>
        {backLink}

        <header className={styles.head}>
          <p className={styles.tags}>
            {judged && <EligibilityBadge value={judged.eligibility} />}
            <span>
              {[policy.operating_org, policy.category]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </p>
          <h1 className={styles.title}>{policy.name}</h1>
          {/* 모바일: 신청 정보를 제목 아래 한 줄로 */}
          <p className={styles.metaMobile}>
            신청 기간 {policy.apply_period || "상시"}
            {policy.days_left !== null && policy.days_left !== undefined && (
              <>
                {" · "}
                <strong className={styles[`tone_${dday.tone}`]}>
                  {dday.label}
                </strong>
              </>
            )}
            {meaningful(detail.apply_method) &&
              detail.apply_method.length <= 16 &&
              ` · ${detail.apply_method}`}
          </p>
          {meaningful(detail.support) && (
            <p className={styles.support}>{detail.support}</p>
          )}
        </header>

        <div className={styles.body}>
          <div className={styles.main}>
            {judged ? (
              <section aria-labelledby="reasons-title">
                <h2 id="reasons-title" className={styles.sectionTitle}>
                  판단 근거
                </h2>
                <ul className={styles.reasons}>
                  {(judged.reasons ?? []).map((reason, index) => (
                    <ReasonItem
                      key={`${reason.condition}-${index}`}
                      variant="detailed"
                      result={reason.result}
                      text={`${reason.condition} ${REASON_RESULT[reason.result]}`}
                      detail={reasonDetail(reason)}
                    />
                  ))}
                </ul>
              </section>
            ) : (
              <section aria-labelledby="conditions-title">
                <h2 id="conditions-title" className={styles.sectionTitle}>
                  지원 대상
                </h2>
                {conditionList.length > 0 ? (
                  <dl className={styles.conditions}>
                    {conditionList.map((line) => (
                      <div key={line.label} className={styles.conditionRow}>
                        <dt>{line.label}</dt>
                        <dd>{line.text}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className={styles.empty}>
                    공고에 따로 적힌 자격 조건이 없어요.
                  </p>
                )}
                <div className={styles.judgeCta}>
                  <p>
                    내가 신청할 수 있는지 궁금하다면 조건을 입력해 판정받아
                    보세요.
                  </p>
                  <Button as={Link} to="/find" variant="secondary">
                    내 조건으로 판정받기
                  </Button>
                </div>
              </section>
            )}

            {original && (
              <>
                <SourceQuote
                  className={styles.sourceWeb}
                  text={original}
                  highlights={sourceText ? [sourceText] : []}
                  url={policy.ref_url || applyUrl}
                />
                <details className={styles.sourceMobile}>
                  <summary>공고 원문 보기</summary>
                  <SourceQuote
                    text={original}
                    highlights={sourceText ? [sourceText] : []}
                    url={policy.ref_url || applyUrl}
                  />
                </details>
              </>
            )}

            <section
              className={styles.documents}
              aria-labelledby="documents-title"
            >
              <div className={styles.documentsHead}>
                <h2 id="documents-title" className={styles.sectionTitle}>
                  제출 서류 체크리스트
                </h2>
                {hasDocuments && (
                  <p className={styles.progressText}>
                    {documents.length}개 중 {readyCount}개 준비
                  </p>
                )}
              </div>
              {hasDocuments && (
                <>
                  <div
                    className={styles.progress}
                    role="progressbar"
                    aria-label="서류 준비"
                    aria-valuemin={0}
                    aria-valuemax={documents.length}
                    aria-valuenow={readyCount}
                  >
                    <span
                      style={{
                        width: `${(readyCount / documents.length) * 100}%`,
                      }}
                    />
                  </div>
                  <ul className={styles.documentList}>
                    {documents.map((name) => (
                      <li key={name}>
                        <Checkbox
                          label={name}
                          checked={checked.includes(name)}
                          onChange={(isChecked) =>
                            toggleDocument(name, isChecked)
                          }
                        />
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <p className={styles.documentsNote}>
                {hasDocuments
                  ? "서류가 공고에 명시되지 않은 정책은 공고 링크로 안내해요. 체크 표시는 이 기기에만 남아요."
                  : "공고에 제출 서류가 따로 적혀 있지 않아요. 운영 기관 공고에서 확인해 주세요."}
              </p>
            </section>
          </div>

          <aside className={styles.side} aria-labelledby="apply-title">
            <h2 id="apply-title" className={styles.sideTitle}>
              신청 안내
            </h2>
            <dl className={styles.applyRows}>
              {applyRows.map((row) => (
                <div
                  key={row.label}
                  className={`${styles.applyRow} ${row.value.length > 16 ? styles.applyRowLong : ""}`}
                >
                  <dt>{row.label}</dt>
                  <dd
                    className={
                      row.tone ? styles[`tone_${row.tone}`] : undefined
                    }
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className={styles.sideActions}>
              {applyUrl &&
              policy.days_left !== undefined &&
              policy.days_left < 0 ? (
                <Button size="lg" disabled>
                  신청이 마감됐어요
                </Button>
              ) : applyUrl ? (
                <Button
                  as="a"
                  href={applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="lg"
                >
                  신청 페이지로 이동
                  <ExternalLink
                    aria-hidden="true"
                    className={styles.buttonIcon}
                  />
                  <span className={styles.srOnly}>(새 창)</span>
                </Button>
              ) : (
                <Button size="lg" disabled>
                  신청 링크가 없어요
                </Button>
              )}
              <Button
                variant="secondary"
                className={saved ? styles.saved : undefined}
                onClick={handleSave}
                // 로그인 확인 중에는 눌러도 로그인 팝업이 잘못 뜨지 않게 잠깐 막는다
                disabled={isAuthLoading}
                aria-pressed={isLoggedIn ? saved : undefined}
                aria-busy={isSaving || undefined}
              >
                {saved ? (
                  <BookmarkCheck
                    aria-hidden="true"
                    className={styles.buttonIcon}
                  />
                ) : (
                  <Bookmark aria-hidden="true" className={styles.buttonIcon} />
                )}
                {saved ? "저장한 정책" : "관심 정책 저장"}
              </Button>
              <p className={styles.saveNotice} role="status" aria-live="polite">
                {saveNotice}
              </p>
              <Link
                to={`/chat/${encodeURIComponent(policyId)}`}
                className={styles.askAi}
              >
                이 정책에 대해 AI에게 묻기
                <ArrowRight aria-hidden="true" className={styles.askIconWeb} />
                <ChevronRight
                  aria-hidden="true"
                  className={styles.askIconMobile}
                />
              </Link>
            </div>
          </aside>
        </div>

        {/* 닫으면 모달이 저장 버튼으로 포커스를 돌려 준다 */}
        <LoginPromptModal
          isOpen={isLoginPromptOpen}
          onClose={() => setIsLoginPromptOpen(false)}
          reason="save"
        />
      </PageContainer>
    </PageLayout>
  );
}
