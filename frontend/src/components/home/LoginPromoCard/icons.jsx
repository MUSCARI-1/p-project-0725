// 피그마 「Icon / 저장 (북마크)」「Icon / 마감 알림 (시계)」 경로 그대로.
// 색을 토큰으로 바꿀 수 있게 stroke만 currentColor로 둠.

export function BookmarkIcon({ className }) {
  return (
    <svg
      className={className}
      width="26"
      height="26"
      viewBox="0 0 26 26"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.733"
      aria-hidden="true"
    >
      <path d="M6.5 3.25H19.5V22.75L13 18.42L6.5 22.75V3.25Z" />
    </svg>
  );
}

export function ClockIcon({ className }) {
  return (
    <svg
      className={className}
      width="26"
      height="26"
      viewBox="0 0 26 26"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.733"
      aria-hidden="true"
    >
      <circle cx="13.005" cy="14.085" r="8.6685" />
      <path d="M13 9.75V14.09L16.25 16.25M9.75 2.17H16.25" />
    </svg>
  );
}
