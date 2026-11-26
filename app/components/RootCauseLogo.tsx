"use client";

interface RootCauseLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function RootCauseLogo({ size = "md", className = "" }: RootCauseLogoProps) {
  const dims =
    size === "sm" ? "h-9 w-9" : size === "lg" ? "h-14 w-14" : "h-11 w-11";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-2xl bg-forest text-cream shadow-soil-sm ${dims} ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 44 44" fill="none" className="h-[74%] w-[74%]">
        <circle cx="31" cy="11" r="4.2" fill="#e8a317" />
        <path d="M22 31V18" stroke="#fbf6ea" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M22 22C16.5 22 12.5 18 12.5 12.5C18 12.5 22 16.5 22 22Z"
          fill="#3f9b5b"
          stroke="#fbf6ea"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M22 18.5C22 13.5 25.8 10 30.8 10C30.8 15 27 18.5 22 18.5Z"
          fill="#63be7d"
          stroke="#fbf6ea"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M9 32.5C13.5 29.5 18 28.5 22 28.5C26 28.5 30.5 29.5 35 32.5"
          stroke="#e8a317"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M12.5 36.5C16.5 34.5 27.5 34.5 31.5 36.5"
          stroke="#fbf6ea"
          strokeOpacity="0.65"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
