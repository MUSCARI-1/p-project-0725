// 홈에서 입력한 상황 문장을 /find(조건 입력)로 넘기는 코드를 한 곳에 모은다.
// 지금은 라우터 state로 넘기고, 나중에 JudgeContext로 바꿀 때 이 파일만 고치면 된다.
// /find에서 받아서 입력칸에 채우는 일은 A가 한다. (location.state.message)

export function goToFind(navigate, text) {
  const message = text.trim();
  if (message) {
    navigate("/find", { state: { message } });
    return;
  }
  navigate("/find");
}
