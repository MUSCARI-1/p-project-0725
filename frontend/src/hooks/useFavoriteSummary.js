import { useEffect, useState } from "react";
import { getFavorites } from "../api.js";
import { isDeadlineSoon } from "../utils/deadline.js";

// 마이페이지와 같은 크기로 한 번에 가져온다 (서버 최대값)
const FAVORITES_SIZE = 100;

// 홈 카드의 "저장한 정책 N건", "마감 임박 N건".
// 로그인 상태(token)일 때 저장 목록을 불러와 { saved, deadline }을 돌려준다.
// 불러오는 중이거나 실패하면 null → 화면은 건수만 숨긴다.
// saved: 저장한 정책 total / deadline: 30일 안에 마감되는 저장 정책 수 (마이페이지 마감 임박 화면과 같은 기준, utils/deadline.js)
export default function useFavoriteSummary(token) {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    setSummary(null);
    if (!token) return undefined;
    let ignore = false;

    getFavorites(token, { page: 1, size: FAVORITES_SIZE })
      .then((response) => {
        if (ignore) return;
        setSummary({
          saved: response.total,
          deadline: response.results.filter(isDeadlineSoon).length,
        });
      })
      .catch(() => {
        // 건수만 못 보여 줄 뿐이라 오류 안내는 하지 않는다 (토큰 만료는 로그인 확인에서 처리)
      });

    return () => {
      ignore = true;
    };
  }, [token]);

  return summary;
}
