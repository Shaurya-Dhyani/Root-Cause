"use client";

import { m as motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Database, ShieldCheck, Sparkles, WifiOff } from "lucide-react";
import dynamic from "next/dynamic";
import { t, type LangCode } from "../i18n";
import { RevealCard } from "./MotionPrimitives";
import { RootCauseLogo } from "./RootCauseLogo";
import { StepIllustration } from "./StepIllustrations";

const HeroFieldIllustration = dynamic(() => import("./HeroFieldIllustration"), {
  loading: () => (
    <div
      className="h-44 w-full rounded-[28px] border border-soil-border/70 bg-gradient-to-b from-[#fdf1d0] via-[#f9e7b8] to-[#e9efe2] sm:h-56"
      aria-hidden="true"
    />
  ),
});

interface LandingScreenProps {
  lang: LangCode;
  onGetStarted: () => void;
}

export default function LandingScreen({ lang, onGetStarted }: LandingScreenProps) {
  const prefersReduced = useReducedMotion();

  const storySteps: Array<{ step: 1 | 2 | 3; titleKey: string; descKey: string }> = [
    { step: 1, titleKey: "story_step1_title", descKey: "story_step1_desc" },
    { step: 2, titleKey: "story_step2_title", descKey: "story_step2_desc" },
    { step: 3, titleKey: "story_step3_title", descKey: "story_step3_desc" },
  ];

  const trustPillars = [
    { icon: ShieldCheck, titleKey: "trust_1_title", descKey: "trust_1_desc" },
    { icon: Database, titleKey: "trust_2_title", descKey: "trust_2_desc" },
    { icon: WifiOff, titleKey: "trust_3_title", descKey: "trust_3_desc" },
  ];

  return (
    <div className="space-y-8 pb-8">
      <section className="flex min-h-[calc(100svh-112px)] flex-col justify-between gap-4 pb-2 pt-0.5">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-soil-border bg-cream-card px-3.5 py-1.5 text-xs font-semibold text-forest shadow-soil-sm">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-turmeric-dark" strokeWidth={2} aria-hidden="true" />
            <span>{t(lang, "hero_badge")}</span>
          </div>

          <div className="flex items-center gap-3">
            <RootCauseLogo size="lg" />
            <div>
              <h1 className="font-display text-3xl font-bold leading-[1.2] tracking-tight text-forest sm:text-4xl">
                {t(lang, "app_name")}
              </h1>
              <p className="mt-0.5 text-base font-semibold text-turmeric-dark">
                {t(lang, "hero_promise")}
              </p>
            </div>
          </div>

          <p className="text-[17px] font-medium leading-relaxed text-soil">
            {t(lang, "hero_title")}
          </p>

          <HeroFieldIllustration />
        </div>

        <div className="pt-1">
          <motion.button
            type="button"
            onClick={onGetStarted}
            whileTap={prefersReduced ? undefined : { scale: 0.97 }}
            whileHover={prefersReduced ? undefined : { y: -1 }}
            transition={{ type: "spring", stiffness: 450, damping: 28 }}
            className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-[24px] bg-forest px-6 py-4 text-lg font-bold text-cream shadow-soil-lg transition-colors hover:bg-forest-deep"
          >
            <span>{t(lang, "get_started")}</span>
            <ArrowRight className="h-5 w-5 shrink-0 text-turmeric" strokeWidth={2.2} aria-hidden="true" />
          </motion.button>
        </div>
      </section>

      <section className="space-y-4 pt-2">
        <RevealCard>
          <p className="text-xs font-bold uppercase tracking-widest text-leaf-dark">
            {t(lang, "story_kicker")}
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold leading-snug text-forest">
            {t(lang, "story_title")}
          </h2>
        </RevealCard>

        <div className="space-y-3.5">
          {storySteps.map((item, idx) => (
            <RevealCard key={item.step} delay={idx * 0.08}>
              <article className="flex items-start gap-4 rounded-[26px] border border-soil-border bg-cream-card p-4 shadow-soil-sm">
                <StepIllustration step={item.step} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-cream">
                      {item.step}
                    </span>
                    <h3 className="font-display text-lg font-bold leading-snug text-forest">
                      {t(lang, item.titleKey)}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-soil-muted">
                    {t(lang, item.descKey)}
                  </p>
                </div>
              </article>
            </RevealCard>
          ))}
        </div>
      </section>

      <section className="space-y-3.5">
        <RevealCard>
          <h2 className="font-display text-2xl font-bold leading-snug text-forest">
            {t(lang, "trust_title")}
          </h2>
        </RevealCard>

        <div className="space-y-3">
          {trustPillars.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <RevealCard key={pillar.titleKey} delay={idx * 0.07}>
                <div className="flex items-start gap-3.5 rounded-[24px] border border-soil-border/90 bg-oat/70 p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream-card text-forest shadow-soil-sm">
                    <Icon className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-forest">
                      {t(lang, pillar.titleKey)}
                    </h3>
                    <p className="mt-0.5 text-[15px] leading-relaxed text-soil-muted">
                      {t(lang, pillar.descKey)}
                    </p>
                  </div>
                </div>
              </RevealCard>
            );
          })}
        </div>
      </section>

      <RevealCard>
        <section className="relative overflow-hidden rounded-[30px] bg-forest p-6 text-cream shadow-soil-lg">
          <svg
            viewBox="0 0 240 120"
            fill="none"
            className="pointer-events-none absolute -right-6 -bottom-4 h-32 w-48 opacity-20"
            aria-hidden="true"
          >
            <path d="M20 110 C60 60 130 45 210 20" stroke="#e8a317" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M90 115 C115 78 165 65 225 50" stroke="#3f9b5b" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div className="relative space-y-3">
            <h2 className="font-display text-2xl font-bold leading-snug text-cream">
              {t(lang, "final_cta_title")}
            </h2>
            <p className="text-base text-cream/85">
              {t(lang, "final_cta_subtitle")}
            </p>
            <motion.button
              type="button"
              onClick={onGetStarted}
              whileTap={prefersReduced ? undefined : { scale: 0.97 }}
              className="mt-2 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-[22px] bg-turmeric px-5 py-3.5 text-base font-extrabold text-forest-deep shadow-soil-md transition-colors hover:bg-[#f2b12b]"
            >
              <span>{t(lang, "get_started")}</span>
              <ArrowRight className="h-5 w-5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
            </motion.button>
          </div>
        </section>
      </RevealCard>
    </div>
  );
}
