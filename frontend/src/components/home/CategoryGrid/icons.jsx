// 피그마 분야 아이콘(40px) 경로 그대로. 색은 토큰으로 바꿀 수 있게 stroke만 currentColor로 둠.

function Icon({ className, children }) {
  return (
    <svg
      className={className}
      width="40"
      height="40"
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function JobIcon({ className }) {
  return (
    <Icon className={className}>
      <rect x="5" y="11.67" width="30" height="21.67" rx="3.33" />
      <path d="M15 11.67V8.33C15 7.89 15.08 7.47 15.25 7.06C15.42 6.65 15.66 6.29 15.98 5.98C16.29 5.66 16.65 5.42 17.06 5.25C17.47 5.08 17.89 5 18.33 5H21.67C22.11 5 22.53 5.08 22.94 5.25C23.35 5.42 23.71 5.66 24.02 5.98C24.34 6.29 24.58 6.65 24.75 7.06C24.92 7.47 25 7.89 25 8.33V11.67" />
      <path d="M5 21.67H35" />
    </Icon>
  );
}

function HousingIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M5 18.34L20 6.67L35 18.34" />
      <rect x="8.33" y="16.67" width="23.33" height="16.67" />
      <rect x="16.67" y="23.33" width="6.67" height="10" />
    </Icon>
  );
}

function EducationIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M3.33 15L20 6.67L36.66 15L20 23.34L3.33 15Z" />
      <path d="M10 18.33V26.66C15 30 25 30 30 26.66V18.33" />
    </Icon>
  );
}

function WelfareIcon({ className }) {
  return (
    <Icon className={className}>
      <rect x="5" y="10" width="30" height="20" rx="3.33" />
      <circle cx="19.995" cy="19.995" r="4.165" />
      <path d="M10 15H11.67M28.33 25H30" />
    </Icon>
  );
}

function RightsIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M20 5L31.66 10V20C31.66 26.67 26.66 31.67 20 35C13.33 31.67 8.33 26.67 8.33 20V10L20 5Z" />
      <path d="M15 20L18.33 23.34L25 16.67" />
    </Icon>
  );
}

// 분야 이름(GET /api/meta의 category_counts 키) → 아이콘
export const CATEGORY_ICONS = {
  일자리: JobIcon,
  주거: HousingIcon,
  교육: EducationIcon,
  "금융·복지·문화": WelfareIcon,
  "참여·기반": RightsIcon,
};
