import { useOutletContext } from "react-router-dom";

// 마이페이지 화면 안에서 공통 틀이 가져온 데이터를 꺼낸다
// { me: { status, data, reload }, setMe(newMe), favorites: { status, items, total, reload, unsave, removeError }, alerts: { status, settings, count, save(next) } }
export default function useMyPage() {
  return useOutletContext();
}
