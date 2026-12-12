import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import Button from "../../../components/ui/Button";
import { chat, getPolicy, recommend } from "../../../api.js";
import { useJudge } from "../../../contexts/JudgeContext.jsx";
import { ELIGIBILITY } from "../../../utils/labels.js";
import { toIncomePayload } from "../../../utils/income.js";
import ChatMessage from "./ChatMessage.jsx";
import {
  GENERAL_SUGGESTIONS,
  GENERAL_THREAD,
  POLICY_SUGGESTIONS,
  detectIncome,
  lastThreadKey,
  loadThread,
  recentPolicyThreads,
  saveThread,
} from "./chatUtils.js";
import styles from "./ChatPage.module.css";

// AI 정책 상담 (Figma 05 · MOBILE 05)
// /chat            : 정책을 고르지 않고 묻기 (내 지역 정책을 먼저 찾아 답함)
// /chat/:policyId  : 이 정책 원문을 근거로 묻기
// 대화는 정책별로 이 탭에 남아서, 메뉴에서 다시 들어오면 마지막 상담을 이어 한다
export default function ChatPage() {
  const { policyId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  // 홈의 예시 질문처럼 다른 화면에서 질문을 들고 왔으면 그 질문을 바로 묻는다
  const askedQuestion = policyId ? null : location.state?.question;
  const threadKey = policyId ?? GENERAL_THREAD;
  const { conditions, results, setConditions, updateResult } = useJudge();
  const [fetchedPolicy, setFetchedPolicy] = useState(null);
  const [messages, setMessages] = useState(() => loadThread(threadKey));
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const listRef = useRef(null);
  const inputId = useId();

  // 추천 결과에서 온 정책이면 판정까지 알고 있다. 아니면 상세 API로 이름만 가져온다.
  const resultPolicy = results.find((item) => item.policy_id === policyId);
  const policy = policyId ? (resultPolicy ?? fetchedPolicy) : null;
  const eligibility = resultPolicy?.eligibility;

  // 메뉴에서 /chat으로 들어왔는데 마지막 상담이 정책 상담이었다면 그 정책으로 이어 간다
  useEffect(() => {
    if (policyId || askedQuestion) return;
    const last = lastThreadKey();
    if (last && last !== GENERAL_THREAD) {
      navigate(`/chat/${encodeURIComponent(last)}`, { replace: true });
    }
    // 처음 들어올 때만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 처음 대화는 useState에서 불러왔으니, 정책이 바뀌었을 때만 다시 불러온다
  const loadedKeyRef = useRef(threadKey);
  useEffect(() => {
    if (loadedKeyRef.current !== threadKey) {
      loadedKeyRef.current = threadKey;
      setMessages(loadThread(threadKey));
    }
    if (!policyId || resultPolicy) return;
    let ignore = false;
    getPolicy(policyId)
      .then((data) => !ignore && setFetchedPolicy(data))
      .catch(() => !ignore && setFetchedPolicy(null));
    return () => {
      ignore = true;
    };
    // 정책이 바뀔 때만 다시 불러온다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [policyId]);

  // 들고 온 질문은 한 번만 보낸다. 새로고침해도 다시 묻지 않게 주소의 state를 비운다.
  const askedRef = useRef(false);
  useEffect(() => {
    if (!askedQuestion || askedRef.current) return;
    askedRef.current = true;
    navigate(location.pathname, { replace: true, state: null });
    send(askedQuestion);
    // 처음 들어올 때만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 대화를 이 탭에 남긴다 (정책을 바꾼 직후 빈 대화로 덮어쓰지 않게 키를 같이 본다)
  const savedKeyRef = useRef(threadKey);
  useEffect(() => {
    if (savedKeyRef.current !== threadKey) {
      savedKeyRef.current = threadKey;
      saveThread(threadKey, loadThread(threadKey));
      return;
    }
    saveThread(threadKey, messages, policy?.name);
  }, [messages, threadKey, policy?.name]);

  // 정책 없이 묻는 화면에서 보여 줄 "이어서 상담하기" 목록
  const recentThreads = policyId ? [] : recentPolicyThreads().slice(0, 3);

  // 새 메시지가 오면 맨 아래로 (웹: 대화 상자 안, 모바일: 페이지)
  useEffect(() => {
    const list = listRef.current;
    if (!list || messages.length === 0) return;
    if (window.matchMedia("(max-width: 767px)").matches) {
      list.lastElementChild?.scrollIntoView({ block: "end" });
    } else {
      list.scrollTop = list.scrollHeight;
    }
  }, [messages, isSending]);

  const startOver = () => {
    setMessages([]);
    setInput("");
  };

  const goGeneral = () => {
    saveThread(GENERAL_THREAD, loadThread(GENERAL_THREAD));
    navigate("/chat");
  };

  const send = async (rawQuestion) => {
    const question = rawQuestion.trim();
    if (!question || isSending) return;

    const history = messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map(({ role, content }) => ({ role, content }));

    setMessages((prev) => [...prev, { role: "user", content: question }]);
    setInput("");
    setIsSending(true);

    // "확인 필요" 정책에 소득을 알려 주면 같은 조건으로 다시 판정한다
    const income = detectIncome(question);
    const canRejudge =
      policyId && conditions && eligibility === "check_needed" && income;

    const [answer, rejudge] = await Promise.allSettled([
      chat({
        question,
        policy_id: policyId,
        region_code: conditions?.region_code,
        history,
      }),
      canRejudge ? rejudgeWithIncome(conditions, income, policyId) : null,
    ]);

    let judgeChange = null;
    if (rejudge.status === "fulfilled" && rejudge.value) {
      const { nextConditions, nextPolicy } = rejudge.value;
      setConditions(nextConditions);
      updateResult(policyId, nextPolicy);
      if (nextPolicy.eligibility !== eligibility) {
        judgeChange = { from: eligibility, to: nextPolicy.eligibility };
      }
    }

    setMessages((prev) => [
      ...prev,
      answer.status === "fulfilled"
        ? {
            role: "assistant",
            content: answer.value.answer,
            sources: answer.value.sources,
            judgeChange,
          }
        : { role: "error", question },
    ]);
    setIsSending(false);
  };

  // 실패한 질문 다시 보내기: 오류와 그 질문을 지우고 다시
  const retry = (question) => {
    setMessages((prev) => prev.slice(0, -2));
    send(question);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    send(input);
  };

  // AI 이름표는 첫 답변에만 (Figma)
  const firstAnswerIndex = messages.findIndex(
    (m) => m.role === "assistant" || m.role === "error",
  );

  const suggestions = policyId ? POLICY_SUGGESTIONS : GENERAL_SUGGESTIONS;
  const lastMessage = messages[messages.length - 1];
  const showSuggestions =
    !isSending && (messages.length === 0 || lastMessage?.role === "assistant");

  return (
    <PageLayout activeMenu="chat">
      <PageContainer className={styles.page}>
        <aside className={styles.side}>
          <h1 className={styles.title}>AI 정책 상담</h1>
          {policy ? (
            <div className={styles.current}>
              <p className={styles.currentLabel}>
                상담 중인 정책
                {eligibility && (
                  <span className={styles.currentStatusMobile}>
                    {" · "}
                    {ELIGIBILITY[eligibility]}
                  </span>
                )}
              </p>
              <div className={styles.currentCard}>
                <Link
                  to={`/policies/${encodeURIComponent(policy.policy_id)}`}
                  className={styles.currentName}
                >
                  {policy.name}
                </Link>
                {eligibility && (
                  <p className={styles.currentStatus}>
                    {ELIGIBILITY[eligibility]}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <p className={styles.intro}>
              정책 원문을 근거로 답해 드려요.
              {conditions?.region_name
                ? ` ${conditions.region_name}와 전국 정책을 먼저 찾아볼게요.`
                : ""}
            </p>
          )}
          {recentThreads.length > 0 && (
            <nav className={styles.recent} aria-labelledby="recent-threads">
              <p id="recent-threads" className={styles.currentLabel}>
                이어서 상담하기
              </p>
              <ul className={styles.recentList}>
                {recentThreads.map((thread) => (
                  <li key={thread.policyId}>
                    <Link
                      to={`/chat/${encodeURIComponent(thread.policyId)}`}
                      className={styles.recentLink}
                    >
                      <span className={styles.recentName}>{thread.name}</span>
                      <span className={styles.recentCount}>
                        질문 {thread.count}개
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          {(policyId || messages.length > 0) && (
            <div className={styles.sideActions}>
              {messages.length > 0 && (
                <button
                  type="button"
                  className={styles.textButton}
                  onClick={startOver}
                >
                  대화 새로 시작
                </button>
              )}
              {policyId && (
                <button
                  type="button"
                  className={styles.textButton}
                  onClick={goGeneral}
                >
                  정책 없이 묻기
                </button>
              )}
            </div>
          )}
        </aside>

        <section className={styles.panel} aria-label="상담 대화">
          <ol className={styles.messages} ref={listRef} aria-live="polite">
            {messages.length === 0 && (
              <ChatMessage
                message={{
                  role: "assistant",
                  content: policy
                    ? `${policy.name}에 대해 궁금한 점을 물어보세요. 공고 원문을 근거로 답해 드려요.`
                    : "어떤 정책이 궁금하세요? 상황을 말씀해 주시면 정책 원문을 근거로 답해 드려요.",
                }}
              />
            )}
            {messages.map((message, index) => (
              <ChatMessage
                key={index}
                message={message}
                showLabel={index === firstAnswerIndex}
                onRetry={
                  message.role === "error"
                    ? () => retry(message.question)
                    : undefined
                }
              />
            ))}
            {isSending && (
              <ChatMessage
                message={{ role: "typing" }}
                showLabel={firstAnswerIndex === -1}
              />
            )}

            {showSuggestions && (
              <li className={styles.suggestions}>
                {suggestions.map((text) => (
                  <button
                    key={text}
                    type="button"
                    className={styles.suggestion}
                    onClick={() => send(text)}
                  >
                    {text}
                  </button>
                ))}
              </li>
            )}
          </ol>

          <form className={styles.form} onSubmit={handleSubmit}>
            <label htmlFor={inputId} className={styles.srOnly}>
              질문 입력
            </label>
            <input
              id={inputId}
              className={styles.input}
              placeholder="정책에 대해 궁금한 점을 물어보세요"
              value={input}
              maxLength={500}
              autoComplete="off"
              onChange={(event) => setInput(event.target.value)}
            />
            <Button
              type="submit"
              size="lg"
              className={styles.send}
              isLoading={isSending}
            >
              보내기
            </Button>
          </form>
        </section>
      </PageContainer>
    </PageLayout>
  );
}

// 소득만 바꿔서 추천을 다시 받고, 이 정책의 새 판정을 찾는다
async function rejudgeWithIncome(conditions, income, policyId) {
  const nextConditions = {
    ...conditions,
    ...toIncomePayload(income),
    income_input: income,
  };
  // message는 이미 한 번 이해했으니 빼고, 화면 복원용 키도 빼고 보낸다
  // eslint-disable-next-line no-unused-vars
  const { message, income_input, request_key, ...body } = nextConditions;
  const response = await recommend({ ...body, page: 1, size: 30 });
  const nextPolicy = response.results?.find(
    (item) => item.policy_id === policyId,
  );
  if (!nextPolicy) return null;
  return { nextConditions, nextPolicy };
}
