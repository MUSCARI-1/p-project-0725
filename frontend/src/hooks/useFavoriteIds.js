import { useCallback, useEffect, useRef, useState } from "react";
import { addFavorite, getFavorites, removeFavorite } from "../api.js";
import { useAuth } from "../contexts/AuthContext.jsx";

// 로그인한 사용자가 저장한 정책의 id 모음과, 저장·해제 함수.
//   const { isLoggedIn, isSaved, toggle } = useFavoriteIds();
//   <button aria-pressed={isSaved(policyId)} onClick={() => toggle(policyId)} />
// - 로그인 상태가 되면 저장 목록을 한 번 가져와 id 집합을 만든다 (추천·검색 응답에는 저장 여부가 없기 때문).
//   목록을 가져오지 못해도 화면은 그대로 쓰고, 저장 표시만 비어 있다.
// - toggle(policyId): 누르는 즉시 화면을 바꾸고 서버에 PUT/DELETE를 보낸다.
//   실패하면 원래대로 되돌리고 오류를 던진다. 호출하는 쪽이 catch해서 안내하면 된다.
//   (토큰 만료 401은 useSessionExpired로 처리)
const PAGE_SIZE = 100; // 서버가 허용하는 최대값
const MAX_PAGES = 50;

export default function useFavoriteIds() {
  const { token, isLoggedIn } = useAuth();
  const [ids, setIds] = useState(() => new Set());
  // 저장·해제를 보내는 중인 정책. 같은 정책을 연달아 눌러도 한 번만 보낸다
  const pending = useRef(new Set());

  useEffect(() => {
    if (!isLoggedIn || !token) {
      setIds(new Set());
      return undefined;
    }
    let isCancelled = false;

    (async () => {
      const found = new Set();
      try {
        for (let page = 1; page <= MAX_PAGES; page += 1) {
          const data = await getFavorites(token, { page, size: PAGE_SIZE });
          data.results.forEach((policy) => found.add(policy.policy_id));
          if (found.size >= data.total || data.results.length === 0) break;
        }
      } catch {
        // 저장 표시를 못 채울 뿐이라 조용히 넘어간다
      }
      if (!isCancelled) setIds(found);
    })();

    return () => {
      isCancelled = true;
    };
  }, [isLoggedIn, token]);

  const isSaved = useCallback((policyId) => ids.has(policyId), [ids]);

  const toggle = useCallback(
    async (policyId) => {
      if (!token || pending.current.has(policyId)) return;
      pending.current.add(policyId);

      const wasSaved = ids.has(policyId);
      const change = (saved) =>
        setIds((prev) => {
          const next = new Set(prev);
          if (saved) next.add(policyId);
          else next.delete(policyId);
          return next;
        });

      change(!wasSaved);
      try {
        await (wasSaved
          ? removeFavorite(token, policyId)
          : addFavorite(token, policyId));
      } catch (error) {
        change(wasSaved);
        throw error;
      } finally {
        pending.current.delete(policyId);
      }
    },
    [token, ids],
  );

  return { isLoggedIn, ids, isSaved, toggle };
}
