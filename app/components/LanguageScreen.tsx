"use client";

import { m as motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Globe } from "lucide-react";
import { t, type LangCode } from "../i18n";
import type { LangOptionItem } from "./TopBar";

interface LanguageScreenProps {
  lang: LangCode;
  langOptions: LangOptionItem[];
  onSelectLang: (code: LangCode) => void;
  onContinue: () => void;
}

export default function LanguageScreen({
  lang,
  langOptions,
  onSelectLang,
  onContinue,
}: LanguageScreenProps) {
  const prefersReduced = useReducedMotion();

  return (
    <section className="space-y-5 pt-2">
      <div className="rounded-[28px] border border-soil-border bg-cream-card p-5 shadow-soil-md sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-leaf-soft text-forest">
            <Globe className="h-6 w-6" strokeWidth={1.9} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold leading-snug text-forest">
              {t(lang, "pick_language_title")}
            </h1>
            <p className="mt-0.5 text-base text-soil-muted">
              {t(lang, "pick_language_subtitle")}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3" role="radiogroup" aria-label={t(lang, "pick_language_title")}>
          {langOptions.map((opt) => {
            const selected = lang === opt.code;
            return (
              <motion.button
                key={opt.code}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onSelectLang(opt.code)}
                whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                transition={{ type: "spring", stiffness: 450, damping: 28 }}
                className={`flex min-h-[76px] w-full items-center justify-between gap-3 rounded-[24px] border-2 px-5 py-4 text-left transition-colors ${
                  selected
                    ? "border-leaf bg-leaf-soft/75 ring-2 ring-leaf/35 shadow-soil-sm"
                    : "border-soil-border bg-cream hover:border-leaf/60 hover:bg-oat/60"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-2xl font-extrabold leading-snug text-forest">
                    {opt.native}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-soil-muted">
                    {opt.english}
                  </div>
                </div>

                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                    selected
                      ? "border-leaf-dark bg-leaf-dark text-cream"
                      : "border-soil-border bg-cream-card text-transparent"
                  }`}
                >
                  {selected ? (
                    <motion.span
                      initial={prefersReduced ? false : { scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 500, damping: 24 }}
                    >
                      <Check className="h-5 w-5" strokeWidth={2.6} aria-hidden="true" />
                    </motion.span>
                  ) : null}
                </span>
              </motion.button>
            );
          })}
        </div>

        <motion.button
          type="button"
          onClick={onContinue}
          whileTap={prefersReduced ? undefined : { scale: 0.97 }}
          className="mt-6 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-[24px] bg-forest px-5 py-3.5 text-base font-bold text-cream shadow-soil-md transition-colors hover:bg-forest-deep"
        >
          <span>{t(lang, "continue_btn")}</span>
          <ArrowRight className="h-5 w-5 shrink-0 text-turmeric" strokeWidth={2.2} aria-hidden="true" />
        </motion.button>
      </div>
    </section>
  );
}
