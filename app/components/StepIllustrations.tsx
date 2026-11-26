"use client";

export function StepIllustration({ step }: { step: 1 | 2 | 3 }) {
  if (step === 1) {
    return (
      <svg viewBox="0 0 64 64" fill="none" className="h-14 w-14 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="56" height="56" rx="18" fill="#e7f3ea" />
        <path d="M32 48V24" stroke="#0f3d27" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M32 30C24 30 19 24.5 19 17.5C26 17.5 32 23 32 30Z"
          fill="#3f9b5b"
          stroke="#0f3d27"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M32 26C32 19.5 37 14.5 44 14.5C44 21.5 39 26 32 26Z"
          fill="#e8a317"
          stroke="#0f3d27"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M18 48C23 44.5 41 44.5 46 48" stroke="#4a3321" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (step === 2) {
    return (
      <svg viewBox="0 0 64 64" fill="none" className="h-14 w-14 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="56" height="56" rx="18" fill="#fdf2d6" />
        <path
          d="M15 44L25 34L33 38L47 22"
          stroke="#0f3d27"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M33 38L47 22L49 30L33 44Z" fill="#3f9b5b" fillOpacity="0.28" />
        <line x1="33" y1="16" x2="33" y2="48" stroke="#e8a317" strokeWidth="1.8" strokeDasharray="3 3" />
        <circle cx="33" cy="38" r="3.5" fill="#e8a317" stroke="#0f3d27" strokeWidth="1.6" />
        <circle cx="47" cy="22" r="3.5" fill="#3f9b5b" stroke="#0f3d27" strokeWidth="1.6" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" fill="none" className="h-14 w-14 shrink-0" aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="18" fill="#e7f3ea" />
      <circle cx="32" cy="32" r="15" fill="#0f3d27" />
      <path
        d="M25 32.5L29.8 37.2L39.5 26.5"
        stroke="#e8a317"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="47" cy="17" r="4.5" fill="#e8a317" stroke="#fbf6ea" strokeWidth="1.5" />
    </svg>
  );
}
