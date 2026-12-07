import { useCallback, useEffect, useState } from "react";

// API 호출 함수를 화면이 열릴 때 한 번 부르고 상태를 돌려준다.
// status: "loading" | "error" | "success"
// reload(): 다시 부르기 (오류 화면의 "다시 시도" 버튼용)
export default function useAsync(asyncFn) {
  const [state, setState] = useState({ status: "loading", data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    setState((prev) => (prev.status === "loading" ? prev : { status: "loading", data: null, error: null }));

    asyncFn()
      .then((data) => {
        if (!isCancelled) setState({ status: "success", data, error: null });
      })
      .catch((error) => {
        if (!isCancelled) setState({ status: "error", data: null, error });
      });

    // 화면이 닫히거나 다시 부를 때 이전 호출 결과는 무시
    return () => {
      isCancelled = true;
    };
    // asyncFn은 호출하는 쪽에서 매 렌더 새로 만들어지므로 attempt로만 다시 부름
  }, [attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...state, reload };
}
