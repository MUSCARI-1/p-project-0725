import { useSyncExternalStore } from "react";
import {
  addRecentSearch,
  getRecentSearches,
  removeRecentSearch,
  subscribeRecentSearches,
} from "../utils/recentSearches.js";

// 최근 검색어 목록과 추가·삭제 함수. Header와 검색 결과 화면이 같은 목록을 본다.
export default function useRecentSearches() {
  const terms = useSyncExternalStore(
    subscribeRecentSearches,
    getRecentSearches,
    () => [],
  );
  return { terms, add: addRecentSearch, remove: removeRecentSearch };
}
