// 마감 알림 설정 목업.
// 백엔드에 알림 API가 아직 없어서, 설정을 이 모듈 변수에 담아 두기만 한다 (새로 고침하면 사라진다).
// 알림은 실제로 발송되지 않는다. 화면은 이 파일을 직접 쓰지 않고 api.js의
// getAlertSettings / saveAlertSettings만 부른다. API가 생기면 api.js만 바꾸면 된다.
//
// 설정 모양: { policies: { [policyId]: { enabled: boolean, timings: number[] } } }
//   timings: 마감 며칠 전에 알릴지 (예: [7, 3, 1])
// 정책에 대한 설정이 없으면 알림을 받지 않는 것으로 본다.

let stored = { policies: {} };

const clone = (value) => JSON.parse(JSON.stringify(value));

export async function fetchAlertSettings() {
  return clone(stored);
}

export async function storeAlertSettings(data) {
  stored = clone(data);
  return clone(stored);
}
