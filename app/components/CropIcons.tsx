"use client";

interface CropIconProps {
  cropId: string;
  active?: boolean;
  className?: string;
}

export function CropIcon({ cropId, active = false, className = "h-9 w-9" }: CropIconProps) {
  const stroke = active ? "#0f3d27" : "#4a3321";

  switch (cropId) {
    case "ragi":
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="18" fill={active ? "#d7edd9" : "#f2ead8"} />
          <path d="M20 33V19" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M20 20C18.5 15 15 12 11.5 12.5" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M20 20C21.5 15 25 12 28.5 12.5" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M20 19C19.2 14 19.6 10.5 20 8.5" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <circle cx="11.5" cy="12.5" r="2.2" fill="#e8a317" stroke={stroke} strokeWidth="1.4" />
          <circle cx="15.5" cy="14" r="1.9" fill="#e8a317" stroke={stroke} strokeWidth="1.3" />
          <circle cx="20" cy="9" r="2.2" fill="#e8a317" stroke={stroke} strokeWidth="1.4" />
          <circle cx="24.5" cy="14" r="1.9" fill="#e8a317" stroke={stroke} strokeWidth="1.3" />
          <circle cx="28.5" cy="12.5" r="2.2" fill="#e8a317" stroke={stroke} strokeWidth="1.4" />
          <path d="M20 27C16.5 26.5 14 24.5 13 22" stroke="#3f9b5b" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case "wheat":
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="18" fill={active ? "#d7edd9" : "#f2ead8"} />
          <path d="M20 33V10" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="16.2" cy="14.5" rx="2.3" ry="3.6" transform="rotate(-28 16.2 14.5)" fill="#e8a317" stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="23.8" cy="14.5" rx="2.3" ry="3.6" transform="rotate(28 23.8 14.5)" fill="#e8a317" stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="16.2" cy="20.5" rx="2.3" ry="3.6" transform="rotate(-28 16.2 20.5)" fill="#e8a317" stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="23.8" cy="20.5" rx="2.3" ry="3.6" transform="rotate(28 23.8 20.5)" fill="#e8a317" stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="20" cy="9.5" rx="2" ry="3.2" fill="#e8a317" stroke={stroke} strokeWidth="1.4" />
          <path d="M20 28C23.5 27.5 26 26 27.5 23.5" stroke="#3f9b5b" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case "onion":
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="18" fill={active ? "#d7edd9" : "#f2ead8"} />
          <path d="M20 14C19 10.5 17.5 8.5 16.5 7.5" stroke="#3f9b5b" strokeWidth="2" strokeLinecap="round" />
          <path d="M20 14C21 10.5 22.5 8.5 23.5 7.5" stroke="#3f9b5b" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M20 13.5C22 16 29 19 29 25C29 29.8 25 32.5 20 32.5C15 32.5 11 29.8 11 25C11 19 18 16 20 13.5Z"
            fill="#d9899b"
            fillOpacity="0.45"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M20 15C18.5 19 16.5 22 16.5 26.5C16.5 29.5 18 31.5 20 32" stroke={stroke} strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M20 15C21.5 19 23.5 22 23.5 26.5C23.5 29.5 22 31.5 20 32" stroke={stroke} strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case "tomato":
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="18" fill={active ? "#d7edd9" : "#f2ead8"} />
          <path
            d="M20 13.5C25.5 13.5 29.5 17.2 29.5 22.5C29.5 28 25.5 32 20 32C14.5 32 10.5 28 10.5 22.5C10.5 17.2 14.5 13.5 20 13.5Z"
            fill="#e35b43"
            fillOpacity="0.85"
            stroke={stroke}
            strokeWidth="1.8"
          />
          <path
            d="M20 14.5L16.5 11.5M20 14.5L23.5 11.5M20 14.5V9.5M14.5 15L20 14.5L25.5 15"
            stroke="#0f3d27"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M14.5 20.5C14.8 18.8 16 17.5 17.8 17" stroke="#fffdf8" strokeOpacity="0.7" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case "coconut":
    default:
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="18" fill={active ? "#d7edd9" : "#f2ead8"} />
          <path d="M22 12C25 9 29 9.5 31.5 12" stroke="#3f9b5b" strokeWidth="2" strokeLinecap="round" />
          <path d="M20 12C17.5 9 13.5 9.5 11.5 11.5" stroke="#3f9b5b" strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="22.5" r="9.5" fill="#7c5333" fillOpacity="0.85" stroke={stroke} strokeWidth="1.8" />
          <circle cx="17.5" cy="19.5" r="1.2" fill="#fbf6ea" />
          <circle cx="22" cy="19.5" r="1.2" fill="#fbf6ea" />
          <circle cx="19.8" cy="22.8" r="1.3" fill="#fbf6ea" />
        </svg>
      );
  }
}
