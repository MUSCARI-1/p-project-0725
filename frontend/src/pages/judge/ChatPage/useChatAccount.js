import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import { deleteChatSession, getChats, getMe, updateMe } from "../../../api.js";

// 대화 저장 동의와 서버에 저장된 대화 목록
//
// consent
//   "guest"       로그인 안 함 (대화는 이 탭에만 남는다)
//   "loading"     로그인 상태나 동의 여부를 확인하는 중
//   "unsupported" 서버가 아직 대화 저장을 지원하지 않음 (화면에 묻지 않는다)
//   "ask"         아직 물어본 적 없음 → 동의를 묻는다
//   "on"          동의함 → 대화가 서버에 저장된다
//   "off"         거절했음 → 다시 묻지 않는다
// sessions: 서버에 저장된 대화 (consent가 "on"일 때만). 최근 대화 먼저
export default function useChatAccount() {
  const { token, isLoggedIn, isAuthLoading } = useAuth();
  const [me, setMe] = useState(null);
  const [meFailed, setMeFailed] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [isUpdating, setIsUpdating] = useState(false);

  // 동의 여부는 로그인 정보(useAuth)에 없어서 여기서 따로 받는다
  useEffect(() => {
    setMe(null);
    setMeFailed(false);
    if (!isLoggedIn || !token) return undefined;
    let ignore = false;
    getMe(token)
      .then((data) => !ignore && setMe(data))
      .catch(() => !ignore && setMeFailed(true));
    return () => {
      ignore = true;
    };
  }, [isLoggedIn, token]);

  let consent;
  if (isAuthLoading) consent = "loading";
  else if (!isLoggedIn) consent = "guest";
  else if (meFailed) consent = "unsupported";
  else if (!me) consent = "loading";
  // 대화 저장 기능이 들어가기 전 서버는 이 값을 주지 않는다
  else if (!("chat_consent_at" in me)) consent = "unsupported";
  else if (me.chat_consent) consent = "on";
  else if (me.chat_consent_at) consent = "off";
  else consent = "ask";

  const isSaving = consent === "on";

  const refreshSessions = useCallback(() => {
    if (!isSaving || !token) {
      setSessions([]);
      return;
    }
    getChats(token)
      .then((data) => setSessions(data.results ?? []))
      // 목록을 못 불러와도 상담은 그대로 된다
      .catch(() => {});
  }, [isSaving, token]);

  useEffect(() => {
    refreshSessions();
  }, [refreshSessions]);

  // 동의하거나 끈다. 끄면 서버가 저장된 대화를 모두 지운다
  const setConsent = useCallback(
    async (value) => {
      if (!token) return false;
      setIsUpdating(true);
      try {
        const data = await updateMe(token, { chat_consent: value });
        setMe(data);
        if (!value) setSessions([]);
        return true;
      } catch {
        return false;
      } finally {
        setIsUpdating(false);
      }
    },
    [token],
  );

  const removeSession = useCallback(
    async (sessionId) => {
      await deleteChatSession(token, sessionId);
      setSessions((prev) => prev.filter((s) => s.session_id !== sessionId));
    },
    [token],
  );

  return {
    token,
    consent,
    isSaving,
    isUpdating,
    sessions,
    refreshSessions,
    setConsent,
    removeSession,
  };
}
