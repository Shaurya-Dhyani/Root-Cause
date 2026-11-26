"use client";

import { m as motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

export default function HeroFieldIllustration() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const sunY = useTransform(scrollYProgress, [0, 1], [0, 28]);
  const farHillY = useTransform(scrollYProgress, [0, 1], [0, 16]);
  const midHillY = useTransform(scrollYProgress, [0, 1], [0, -8]);
  const foreHillY = useTransform(scrollYProgress, [0, 1], [0, -20]);

  return (
    <div
      ref={containerRef}
      className="relative h-44 w-full overflow-hidden rounded-[28px] border border-soil-border/70 bg-gradient-to-b from-[#fdf1d0] via-[#f9e7b8] to-[#e9efe2] shadow-soil-md sm:h-56"
      aria-hidden="true"
    >
      <motion.div
        style={prefersReduced ? undefined : { y: sunY }}
        className="pointer-events-none absolute inset-x-0 top-2 flex justify-center"
      >
        <motion.div
          animate={
            prefersReduced
              ? undefined
              : { scale: [1, 1.07, 1], opacity: [0.75, 0.95, 0.75] }
          }
          transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
          className="relative flex h-24 w-24 items-center justify-center rounded-full bg-turmeric/25 blur-sm"
        >
          <div className="h-14 w-14 rounded-full bg-gradient-to-b from-[#f7c143] to-turmeric shadow-[0_0_40px_rgba(232,163,23,0.45)]" />
        </motion.div>
      </motion.div>

      <svg
        viewBox="0 0 400 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <circle cx="200" cy="60" r="78" stroke="#e8a317" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="4 6" fill="none" />
        <circle cx="200" cy="60" r="108" stroke="#e8a317" strokeOpacity="0.12" strokeWidth="1" strokeDasharray="3 8" fill="none" />
      </svg>

      <motion.svg
        style={prefersReduced ? undefined : { y: farHillY }}
        viewBox="0 0 400 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M0 132 C70 98 135 110 205 124 C275 138 335 104 400 120 L400 220 L0 220 Z"
          fill="#c4dcc6"
        />
      </motion.svg>

      <motion.svg
        style={prefersReduced ? undefined : { y: midHillY }}
        viewBox="0 0 400 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M0 148 C95 166 155 124 240 136 C315 147 360 132 400 144 L400 220 L0 220 Z"
          fill="#3f9b5b"
          fillOpacity="0.82"
        />
        <path
          d="M0 162 C95 178 165 142 248 153 C320 163 365 148 400 156"
          stroke="#fbf6ea"
          strokeOpacity="0.28"
          strokeWidth="1.4"
          fill="none"
        />
      </motion.svg>

      <motion.svg
        style={prefersReduced ? undefined : { y: foreHillY }}
        viewBox="0 0 400 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M0 176 C80 158 175 184 265 170 C325 160 365 168 400 174 L400 230 L0 230 Z"
          fill="#0f3d27"
        />
        <path
          d="M0 198 C105 186 215 206 315 192 C355 186 382 190 400 194 L400 230 L0 230 Z"
          fill="#4a3321"
        />
        <path
          d="M16 184 C115 169 205 191 295 177 C340 170 375 175 395 180"
          stroke="#e8a317"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          fill="none"
        />

        <motion.g
          style={{ transformOrigin: "54px 180px" }}
          animate={prefersReduced ? undefined : { rotate: [-2.5, 3, -2.5] }}
          transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
        >
          <path d="M54 180 C53 156 50 138 46 122" stroke="#fbf6ea" strokeWidth="2" strokeLinecap="round" fill="none" />
          <ellipse cx="44" cy="128" rx="3" ry="5.5" transform="rotate(-22 44 128)" fill="#e8a317" />
          <ellipse cx="51" cy="136" rx="2.8" ry="5" transform="rotate(24 51 136)" fill="#e8a317" />
          <ellipse cx="47" cy="146" rx="2.8" ry="5" transform="rotate(-20 47 146)" fill="#f3c552" />
        </motion.g>

        <motion.g
          style={{ transformOrigin: "80px 176px" }}
          animate={prefersReduced ? undefined : { rotate: [2, -2.8, 2] }}
          transition={{ duration: 5.1, repeat: Infinity, ease: "easeInOut" }}
        >
          <path d="M80 176 C82 152 86 134 90 116" stroke="#fbf6ea" strokeWidth="2" strokeLinecap="round" fill="none" />
          <ellipse cx="91" cy="122" rx="2.8" ry="5.2" transform="rotate(20 91 122)" fill="#e8a317" />
          <ellipse cx="83" cy="130" rx="2.6" ry="4.8" transform="rotate(-24 83 130)" fill="#f3c552" />
        </motion.g>

        <motion.g
          style={{ transformOrigin: "326px 172px" }}
          animate={prefersReduced ? undefined : { rotate: [-2, 3.2, -2] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
        >
          <path d="M326 172 C324 148 320 130 315 112" stroke="#fbf6ea" strokeWidth="2" strokeLinecap="round" fill="none" />
          <ellipse cx="314" cy="118" rx="3" ry="5.5" transform="rotate(-20 314 118)" fill="#e8a317" />
          <ellipse cx="322" cy="126" rx="2.8" ry="5" transform="rotate(25 322 126)" fill="#f3c552" />
          <ellipse cx="318" cy="138" rx="2.8" ry="5" transform="rotate(-18 318 138)" fill="#e8a317" />
        </motion.g>

        <motion.g
          style={{ transformOrigin: "352px 174px" }}
          animate={prefersReduced ? undefined : { rotate: [2.5, -2.2, 2.5] }}
          transition={{ duration: 4.1, repeat: Infinity, ease: "easeInOut" }}
        >
          <path d="M352 174 C355 153 359 138 364 124" stroke="#fbf6ea" strokeWidth="1.9" strokeLinecap="round" fill="none" />
          <path d="M364 124 C358 122 354 116 355 110 C361 112 365 117 364 124 Z" fill="#63be7d" />
          <path d="M360 136 C366 133 372 135 375 140 C369 142 363 141 360 136 Z" fill="#63be7d" />
        </motion.g>
      </motion.svg>
    </div>
  );
}
