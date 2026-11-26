"use client";

import { m as motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";

interface RevealCardProps {
  children: ReactNode;
  delay?: number;
  className?: string;
}

export function RevealCard({ children, delay = 0, className = "" }: RevealCardProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface CountUpNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  locale?: string;
  startRatio?: number;
  className?: string;
}

export function CountUpNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  locale = "en-IN",
  startRatio = 0.85,
  className = "",
}: CountUpNumberProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const [display, setDisplay] = useState<number>(value);

  useEffect(() => {
    if (prefersReduced || !inView) {
      setDisplay(value);
      return;
    }

    const startVal = value * startRatio;
    const duration = 420;
    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(startVal + (value - startVal) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, prefersReduced, startRatio, value]);

  const formatNum = (n: number) => {
    const rounded = decimals === 0 ? Math.round(n) : Number(n.toFixed(decimals));
    return rounded.toLocaleString(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  };

  const finalFormatted = `${prefix}${formatNum(value)}${suffix}`;
  const liveFormatted = `${prefix}${formatNum(prefersReduced ? value : display)}${suffix}`;

  return (
    <span ref={ref} className={className} aria-label={finalFormatted}>
      <span aria-hidden="true">{liveFormatted}</span>
    </span>
  );
}
