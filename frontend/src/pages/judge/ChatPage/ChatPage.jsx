import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import PageLayout from "../../../components/layout/PageLayout";
import PageContainer from "../../../components/layout/PageContainer";
import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";
import { chat, getChatSession, getPolicy, recommend } from "../../../api.js";
import { useJudge } from "../../../contexts/JudgeContext.jsx";
import { ELIGIBILITY } from "../../../utils/labels.js";
import { toIncomePayload } from "../../../utils/income.js";
import ChatMessage from "./ChatMessage.jsx";
import ChatHistory, { historyMeta } from "./ChatHistory.jsx";
import useChatAccount from "./useChatAccount.js";
import {
  GENERAL_SUGGESTIONS,
  GENERAL_THREAD,
  POLICY_SUGGESTIONS,
  archiveThread,
  clearThreadSessions,
  deleteThread,
  detectIncome,
  forgetSessionPolicy,
  lastThreadKey,
  loadThread,
  localThreads,
  rememberSessionPolicy,
  replaceThread,
  restoreArchived,
  saveThread,
  sessionPolicy,
  setThreadSession,
  threadSessionId,
} from "./chatUtils.js";
import styles from "./ChatPage.module.css";

// AI 정책 상담 (Figma 05 · MOBILE 05)
// /chat            : 정책을 고르지 않고 묻기 (내 지역 정책을 먼저 찾아 답함)
// /chat/:policyId  : 이 정책 원문을 근거로 묻기
// 대화는 정책별로 이 탭에 남아서, 메뉴에서 다시 들어오면 마지막 상담을 이어 한다
// 대화 저장에 동의한 회원은 대화가 서버에도 저장되어, 왼쪽 "지난 대화"에서 다른 기기에서도 다시 열 수 있다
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
  // 지금 대화가 이어 쓰는 서버 대화 번호 (저장하지 않으면 null)
  const [activeSessionId, setActiveSessionId] = useState(() =>
    threadSessionId(threadKey),
  );
  // 지우기·저장 끄기 확인 창: { type: "delete", item } | { type: "consentOff" }
  const [confirm, setConfirm] = useState(null);
  const [notice, setNotice] = useState("");
  const account = useChatAccount();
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
      setActiveSessionId(threadSessionId(threadKey));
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

  // 하던 대화는 "지난 대화"에 남기고 새로 시작한다. 다음 질문부터는 새 대화로 저장된다
  const startOver = () => {
    archiveThread(threadKey);
    setMessages([]);
    setInput("");
    setActiveSessionId(null);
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
    setNotice("");

    // 대화 저장에 동의했으면 이어 쓰던 대화 번호를 같이 보낸다 (없으면 서버가 새 대화로 저장)
    const sentSessionId = account.isSaving ? threadSessionId(threadKey) : null;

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
        session_id: sentSessionId,
        token: account.token ?? undefined,
      }),
      canRejudge ? rejudgeWithIncome(conditions, income, policyId) : null,
    ]);

    if (answer.status === "fulfilled" && account.isSaving) {
      const savedId = answer.value.session_id ?? null;
      // 저장에 실패했으면(지워진 대화 번호 등) null이 온다. 다음 질문은 새 대화로 저장한다
      setThreadSession(threadKey, savedId);
      setActiveSessionId(savedId);
      if (savedId) {
        rememberSessionPolicy(savedId, policyId, policy?.name);
        account.refreshSessions();
      }
    }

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

  // 지난 대화 열기
  const openHistory = async (item) => {
    setNotice("");
    if (item.archiveId) {
      // "대화 새로 시작" 전에 하던 대화: 그 정책의 지금 대화로 되돌린다
      const key = restoreArchived(item.archiveId);
      if (!key) return;
      if (key === threadKey) {
        setMessages(loadThread(key));
        setActiveSessionId(threadSessionId(key));
      } else if (key === GENERAL_THREAD) {
        navigate("/chat");
      } else {
        navigate(`/chat/${encodeURIComponent(key)}`);
      }
      return;
    }
    if (item.key) {
      // 이 탭에 남은 대화
      if (item.key === threadKey) return;
      if (item.key === GENERAL_THREAD) goGeneral();
      else navigate(`/chat/${encodeURIComponent(item.key)}`);
      return;
    }
    // 서버에 저장된 대화: 이 기기에서 시작한 정책 상담이면 그 정책 화면으로, 아니면 정책 없이 묻기로 연다
    const linked = sessionPolicy(item.sessionId);
    const key = linked?.policyId ?? GENERAL_THREAD;
    try {
      const data = await getChatSession(account.token, item.sessionId);
      const restored = (data.messages ?? [])
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map(({ role, content }) => ({ role, content }));
      replaceThread(key, restored, item.sessionId, linked?.name);
      if (key === threadKey) {
        setMessages(restored);
        setActiveSessionId(item.sessionId);
      } else {
        navigate(
          key === GENERAL_THREAD ? "/chat" : `/chat/${encodeURIComponent(key)}`,
        );
      }
    } catch {
      setNotice("대화를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  };

  const deleteHistory = async (item) => {
    setConfirm(null);
    setNotice("");
    if (item.archiveId) {
      deleteThread(item.key, item.archiveId);
      // 목록을 다시 그리기 위해
      setMessages((prev) => [...prev]);
      return;
    }
    if (item.key) {
      deleteThread(item.key);
      if (item.key === threadKey) {
        setMessages([]);
        setActiveSessionId(null);
      } else {
        // 목록을 다시 그리기 위해
        setMessages((prev) => [...prev]);
      }
      return;
    }
    try {
      await account.removeSession(item.sessionId);
      forgetSessionPolicy(item.sessionId);
      if (item.sessionId === activeSessionId) {
        setMessages([]);
        setThreadSession(threadKey, null);
        setActiveSessionId(null);
      }
    } catch {
      setNotice("대화를 지우지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  };

  const turnOffSaving = async () => {
    setConfirm(null);
    const ok = await account.setConsent(false);
    if (ok) {
      clearThreadSessions();
      forgetSessionPolicy();
      setActiveSessionId(null);
    } else {
      setNotice("설정을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  };

  const answerConsent = async (value) => {
    const ok = await account.setConsent(value);
    if (!ok) setNotice("설정을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.");
  };

  // 지난 대화 목록: 저장 중이면 서버 대화, 아니면 이 탭의 대화
  const historyItems = account.isSaving
    ? account.sessions.map((session) => {
        const linked = sessionPolicy(session.session_id);
        const meta = historyMeta(
          Math.ceil((session.message_count ?? 0) / 2),
          session.updated_at,
        );
        return {
          id: `s${session.session_id}`,
          sessionId: session.session_id,
          title: session.title || "새 대화",
          meta: linked?.name ? `${linked.name} · ${meta}` : meta,
          isActive: session.session_id === activeSessionId,
        };
      })
    : localThreads().map((thread) => ({
        id: thread.archiveId ? `a${thread.archiveId}` : `l${thread.key}`,
        key: thread.key,
        archiveId: thread.archiveId,
        title: thread.title,
        meta: thread.policyName
          ? `${thread.policyName} · ${historyMeta(thread.count)}`
          : historyMeta(thread.count),
        isActive: !thread.archiveId && thread.key === threadKey,
      }));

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
          <ChatHistory
            items={historyItems}
            onOpen={openHistory}
            onDelete={(item) => setConfirm({ type: "delete", item })}
            note={
              <SavingNote
                consent={account.consent}
                isUpdating={account.isUpdating}
                onTurnOn={() => answerConsent(true)}
                onTurnOff={() => setConfirm({ type: "consentOff" })}
              />
            }
          />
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
          {account.consent === "ask" && (
            <div
              className={styles.consent}
              role="region"
              aria-label="대화 저장"
            >
              <p className={styles.consentText}>
                <strong>대화를 저장할까요?</strong> 저장하면 다른 기기에서도
                이어 볼 수 있고, 대화에서 찾은 관심사로 맞춤 추천을 받아요.
                언제든 끌 수 있어요.
              </p>
              <div className={styles.consentActions}>
                <Button
                  size="md"
                  onClick={() => answerConsent(true)}
                  isLoading={account.isUpdating}
                >
                  저장할게요
                </Button>
                <Button
                  size="md"
                  variant="secondary"
                  onClick={() => answerConsent(false)}
                  disabled={account.isUpdating}
                >
                  저장 안 할게요
                </Button>
              </div>
            </div>
          )}
          {notice && (
            <p className={styles.notice} role="alert">
              {notice}
            </p>
          )}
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
            <p className={styles.disclaimer}>
              AI 답변은 틀릴 수 있어요. 신청 전에 공고문을 꼭 확인하세요.
            </p>
          </form>
        </section>
      </PageContainer>

      <Modal
        isOpen={confirm?.type === "delete"}
        onClose={() => setConfirm(null)}
        title="이 대화를 지울까요?"
      >
        <p className={styles.modalText}>
          {confirm?.item?.title ? `"${confirm.item.title}" ` : ""}
          대화를 지우면 다시 볼 수 없어요.
        </p>
        <div className={styles.modalActions}>
          <Button variant="secondary" onClick={() => setConfirm(null)}>
            취소
          </Button>
          <Button onClick={() => deleteHistory(confirm.item)}>지우기</Button>
        </div>
      </Modal>

      <Modal
        isOpen={confirm?.type === "consentOff"}
        onClose={() => setConfirm(null)}
        title="대화 저장을 끌까요?"
      >
        <p className={styles.modalText}>
          저장된 대화가 모두 지워지고, 대화에서 찾은 관심사도 맞춤 추천에 쓰지
          않아요. 상담은 그대로 할 수 있어요.
        </p>
        <div className={styles.modalActions}>
          <Button variant="secondary" onClick={() => setConfirm(null)}>
            취소
          </Button>
          <Button onClick={turnOffSaving}>저장 끄기</Button>
        </div>
      </Modal>
    </PageLayout>
  );
}

// 지난 대화 아래 한 줄: 대화가 어디에 남는지와 저장 켜기·끄기
function SavingNote({ consent, isUpdating, onTurnOn, onTurnOff }) {
  if (consent === "loading" || consent === "ask") return null;
  // 로그인 버튼은 헤더에 있어서 여기서는 안내만 한다
  if (consent === "guest") {
    return (
      <p className={styles.noteText}>
        대화는 이 창을 닫으면 사라져요. 로그인하면 저장해 두고 다른 기기에서도
        이어 볼 수 있어요.
      </p>
    );
  }
  if (consent === "unsupported") {
    return <p className={styles.noteText}>대화는 이 창을 닫으면 사라져요.</p>;
  }
  const isOn = consent === "on";
  return (
    <p className={styles.noteText}>
      {isOn ? "대화가 저장되고 있어요. " : "대화를 저장하지 않고 있어요. "}
      <button
        type="button"
        className={styles.textButton}
        onClick={isOn ? onTurnOff : onTurnOn}
        disabled={isUpdating}
      >
        {isOn ? "저장 끄기" : "저장 켜기"}
      </button>
    </p>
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
