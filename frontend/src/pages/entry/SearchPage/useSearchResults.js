import { useCallback, useEffect, useRef, useState } from "react";
import { searchPolicies } from "../../../api.js";

export const PAGE_SIZE = 10;

const INITIAL = {
  status: "loading", // "loading" | "error" | "success"
  items: [],
  total: null,
  page: 0,
  isLoadingMore: false,
  hasMoreError: false,
};

// 검색 조건(q, category, sort)이 바뀌면 처음부터 다시 받고, loadMore()로 다음 쪽을 이어 붙인다.
export default function useSearchResults({ q, category, sort }) {
  const [state, setState] = useState(INITIAL);
  const [attempt, setAttempt] = useState(0);
  // 더 보기 중에 조건이 바뀌면 늦게 온 응답을 버리기 위한 표시
  const requestId = useRef(0);

  const buildParams = useCallback(
    (page) => {
      const params = { sort, page, size: PAGE_SIZE };
      if (q) params.q = q;
      if (category) params.category = category;
      return params;
    },
    [q, category, sort],
  );

  useEffect(() => {
    const id = ++requestId.current;
    setState(INITIAL);

    searchPolicies(buildParams(1))
      .then((data) => {
        if (id !== requestId.current) return;
        setState({
          ...INITIAL,
          status: "success",
          items: data.results ?? [],
          total: data.total ?? 0,
          page: 1,
        });
      })
      .catch(() => {
        if (id !== requestId.current) return;
        setState({ ...INITIAL, status: "error" });
      });

    return () => {
      requestId.current++;
    };
  }, [buildParams, attempt]);

  const loadMore = useCallback(() => {
    const id = requestId.current;
    setState((prev) => ({ ...prev, isLoadingMore: true, hasMoreError: false }));

    searchPolicies(buildParams(state.page + 1))
      .then((data) => {
        if (id !== requestId.current) return;
        setState((prev) => ({
          ...prev,
          items: [...prev.items, ...(data.results ?? [])],
          total: data.total ?? prev.total,
          page: prev.page + 1,
          isLoadingMore: false,
        }));
      })
      .catch(() => {
        if (id !== requestId.current) return;
        setState((prev) => ({ ...prev, isLoadingMore: false, hasMoreError: true }));
      });
  }, [buildParams, state.page]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return {
    ...state,
    hasMore: state.status === "success" && state.items.length < (state.total ?? 0),
    loadMore,
    reload,
  };
}
