"use client";

import { m as motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { t, type LangCode } from "../i18n";
import { RootCauseLogo } from "./RootCauseLogo";

export type AppStep = "landing" | "language" | "selector" | "result";

export interface LangOptionItem {
  code: LangCode;
  native: string;
  short: string;
  english: string;
  speech: string;
}

interface TopBarProps {
  step: AppStep;
  lang: LangCode;
  langOptions: LangOptionItem[];
  onBack: () => void;
  onLogoClick: () => void;
  onLanguageChange: (code: LangCode) => void;
}

export default function TopBar({
  step,
  lang,
  langOptions,
  onBack,
  onLogoClick,
  onLanguageChange,
}: TopBarProps) {
  const prefersReduced = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 14);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-30 transition-all duration-300 ${
        scrolled
          ? "border-b border-soil-border/80 bg-cream/85 py-2 shadow-soil-sm backdrop-blur-md"
          : "border-b border-transparent bg-cream/70 py-3 backdrop-blur-sm"
      }`}
    >
      <div className="mx-auto flex max-w-lg items-center justify-between gap-1.5 px-3 sm:gap-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          {step !== "landing" ? (
            <motion.button
              type="button"
              onClick={onBack}
              whileTap={prefersReduced ? undefined : { scale: 0.94 }}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-soil-border bg-cream-card text-soil shadow-soil-sm transition-colors hover:bg-oat"
              aria-label={t(lang, "change_selection")}
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={2} />
            </motion.button>
          ) : null}

          <button
            type="button"
            onClick={onLogoClick}
            className="flex min-w-0 items-center gap-2 rounded-2xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-leaf"
            aria-label={t(lang, "app_name")}
          >
            <RootCauseLogo
              size={scrolled ? "sm" : "md"}
              className={`transition-transform duration-200 ${
                step !== "landing" ? "hidden min-[400px]:inline-flex" : ""
              }`}
            />
            <div className="min-w-0">
              <div className="font-display truncate text-[15px] font-bold leading-tight text-forest sm:text-lg">
                {t(lang, "app_name")}
              </div>
              {!scrolled ? (
                <div className="hidden truncate text-[11px] font-medium text-soil-muted sm:block">
                  {t(lang, "app_tagline")}
                </div>
              ) : null}
            </div>
          </button>
        </div>

        <div
          className="relative flex shrink-0 items-center rounded-2xl border border-soil-border bg-oat/80 p-1"
          role="group"
          aria-label={t(lang, "change_language")}
        >
          {langOptions.map((opt) => {
            const active = lang === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => onLanguageChange(opt.code)}
                aria-pressed={active}
                className={`relative z-10 flex min-h-[40px] items-center justify-center rounded-xl px-2 text-xs font-bold transition-colors sm:px-2.5 ${
                  active ? "text-cream" : "text-soil hover:text-forest"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="top-lang-pill"
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 32 }
                    }
                    className="absolute inset-0 -z-10 rounded-xl bg-forest shadow-soil-sm"
                  />
                ) : null}
                <span className="whitespace-nowrap">{opt.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {step === "result" ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-soil-border/40">
          <motion.div
            className="h-full origin-left bg-gradient-to-r from-leaf to-forest"
            style={{ scaleX: prefersReduced ? 1 : scaleX }}
          />
        </div>
      ) : null}
    </header>
  );
}
