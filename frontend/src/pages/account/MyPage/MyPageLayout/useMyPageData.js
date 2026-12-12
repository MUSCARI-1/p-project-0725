import { useCallback, useEffect, useState } from "react";
import {
  getAlertSettings,
  getFavorites,
  getMe,
  removeFavorite,
  saveAlertSettings,
} from "../../../../api.js";
import useAsync from "../../../../hooks/useAsync.js";
import useSessionExpired from "../../../../hooks/useSessionExpired.js";
import { isDeadlineSoon } from "../../../../utils/deadline.js";
import { toMyPageMessage } from "../../../../utils/mypageErrors.js";

// 한 번에 가져오는 관심 정책 수. 서버가 허용하는 최대값(백엔드 README: size 최대 100)
const FAVORITES_SIZE = 100;

// 마이페이지 세 화면이 함께 쓰는 데이터 (왼쪽 메뉴의 이름·개수도 여기서 나온다)
// 화면을 오가도 다시 불러오지 않게 공통 틀(MyPageLayout)이 한 번만 가져온다
export default function useMyPageData(token) {
  const handleExpired = useSessionExpired();
  const meAsync = useAsync(() => getMe(token));
  const favoritesAsync = useAsync(() =>
    getFavorites(token, { page: 1, size: FAVORITES_SIZE }),
  );

  // 토큰이 만료돼서 401이 오면 로그아웃하고 로그인 화면으로 보낸다
  const isExpired = [meAsync.error, favoritesAsync.error].some(
    (error) => error?.status === 401,
  );
  useEffect(() => {
    if (isExpired) handleExpired({ status: 401 });
    // 401을 처음 받았을 때 한 번만 처리한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isExpired]);

  // 프로필을 저장하면 서버가 돌려준 새 값으로 바꾼다
  const [savedMe, setSavedMe] = useState(null);
  // 저장 해제한 정책 id. 목록에서 바로 빼고, 요청이 실패하면 다시 넣는다
  const [removedIds, setRemovedIds] = useState(() => new Set());
  const [removeError, setRemoveError] = useState("");

  const me = {
    status: meAsync.status,
    data: savedMe ?? meAsync.data,
    reload: meAsync.reload,
  };

  const { reload: reloadFavorites } = favoritesAsync;
  const reloadFavoritesAll = useCallback(() => {
    setRemovedIds(new Set());
    setRemoveError("");
    reloadFavorites();
  }, [reloadFavorites]);

  const results = favoritesAsync.data?.results ?? [];
  const items = results.filter((policy) => !removedIds.has(policy.policy_id));
  const total = favoritesAsync.data
    ? favoritesAsync.data.total - (results.length - items.length)
    : 0;

  const unsave = useCallback(
    async (policy) => {
      setRemoveError("");
      setRemovedIds((prev) => new Set(prev).add(policy.policy_id));
      try {
        await removeFavorite(token, policy.policy_id);
      } catch (error) {
        setRemovedIds((prev) => {
          const next = new Set(prev);
          next.delete(policy.policy_id);
          return next;
        });
        if (handleExpired(error)) return;
        setRemoveError(toMyPageMessage(error, "removeFailed"));
      }
    },
    [token, handleExpired],
  );

  // 마감 알림 설정 (백엔드 API가 아직 없어 api.js가 목업을 돌려준다)
  const alertsAsync = useAsync(() => getAlertSettings());
  const [savedAlertSettings, setSavedAlertSettings] = useState(null);
  const alertSettings = savedAlertSettings ??
    alertsAsync.data ?? { policies: {} };

  const saveAlerts = useCallback(async (next) => {
    const stored = await saveAlertSettings(next);
    setSavedAlertSettings(stored);
    return stored;
  }, []);

  // 알림을 켠 정책 수. 마감이 지나지 않은 저장 정책만 센다
  const alertCount =
    alertsAsync.status === "success" && favoritesAsync.status === "success"
      ? items.filter(
          (policy) =>
            isDeadlineSoon(policy) &&
            alertSettings.policies[policy.policy_id]?.enabled,
        ).length
      : null;

  const alerts = {
    status: alertsAsync.status,
    settings: alertSettings,
    count: alertCount,
    save: saveAlerts,
  };

  const favorites = {
    status: favoritesAsync.status,
    items,
    total,
    // 마감 임박(30일 이내) 저장 정책 수. 홈 카드와 같은 기준
    deadlineCount:
      favoritesAsync.status === "success"
        ? items.filter(isDeadlineSoon).length
        : null,
    reload: reloadFavoritesAll,
    unsave,
    removeError,
  };

  return { me, setMe: setSavedMe, favorites, alerts };
}
