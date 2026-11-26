"use client";

import { m as motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Square,
  TrendingUp,
  Volume2,
} from "lucide-react";
import { formatShortDateLocalized, localizedName, t, type LangCode } from "../i18n";
import type { AdviceOutput } from "../types/market";
import { CountUpNumber } from "./MotionPrimitives";

interface AdviceCardProps {
  advice: AdviceOutput;
  cropName: string;
  mandiName: string;
  currentPrice: number;
  change7dPct: number;
  lang: LangCode;
  isPlaying: boolean;
  onToggleAudio: () => void;
}

function ConfidenceGauge({
  level,
  isWait,
}: {
  level: "High" | "Medium" | "Low";
  isWait: boolean;
}) {
  const ratio = level === "High" ? 0.9 : level === "Medium" ? 0.58 : 0.28;
  const arcLength = 94.25;
  const strokeColor =
    level === "High" ? "#1d6b39" : level === "Medium" ? "#e8a317" : "#6c4f37";
  const trackColor = isWait ? "#ead9b0" : "#cde3d3";

  return (
    <svg viewBox="0 0 76 44" className="h-9 w-16 shrink-0" aria-hidden="true">
      <path
        d="M8 38 A30 30 0 0 1 68 38"
        fill="none"
        stroke={trackColor}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M8 38 A30 30 0 0 1 68 38"
        fill="none"
        stroke={strokeColor}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={`${arcLength * ratio} ${arcLength}`}
      />
      <circle cx="38" cy="38" r="3.5" fill="#0f3d27" />
    </svg>
  );
}

function SoundWaveBars({ active, reduced }: { active: boolean; reduced: boolean }) {
  const heights = [0.55, 0.95, 0.7, 0.85];
  return (
    <span className="inline-flex h-4 items-center gap-[3px]" aria-hidden="true">
      {heights.map((h, i) => (
        <motion.span
          key={i}
          className="inline-block h-4 w-[3px] origin-bottom rounded-full bg-turmeric"
          animate={
            active && !reduced
              ? { scaleY: [0.35, h, 0.4, 1, 0.35] }
              : { scaleY: active ? h : 0.4 }
          }
          transition={
            active && !reduced
              ? {
                  duration: 0.75,
                  repeat: Infinity,
                  delay: i * 0.12,
                  ease: "easeInOut",
                }
              : { duration: 0.15 }
          }
        />
      ))}
    </span>
  );
}

export default function AdviceCard({
  advice,
  cropName,
  mandiName,
  currentPrice,
  change7dPct,
  lang,
  isPlaying,
  onToggleAudio,
}: AdviceCardProps) {
  const prefersReduced = useReducedMotion();
  const isWait = advice.action === "WAIT";

  const reasonText = t(lang, `reason_${advice.reason_code}`, {
    days: advice.horizon_days,
    pct: Math.abs(advice.expected_change_pct).toFixed(1),
    peak: Math.round(advice.peak_price),
  });

  const confidenceKey = `confidence_${advice.confidence.toLowerCase()}`;
  const ConfidenceIcon =
    advice.confidence === "High"
      ? ShieldCheck
      : advice.confidence === "Medium"
      ? ShieldAlert
      : AlertTriangle;

  const is7dUp = change7dPct >= 0;

  return (
    <div className="space-y-3.5">
      <section
        className={`relative overflow-hidden rounded-[30px] border-2 p-5 shadow-soil-lg ${
          isWait
            ? "border-turmeric/75 bg-gradient-to-br from-turmeric-soft via-cream-card to-[#faebc6]"
            : "border-leaf/65 bg-gradient-to-br from-leaf-soft via-cream-card to-[#dcefe1]"
        }`}
      >
        <svg
          viewBox="0 0 180 120"
          fill="none"
          className="pointer-events-none absolute -top-4 -right-6 h-28 w-40 opacity-20"
          aria-hidden="true"
        >
          <path
            d="M20 10C65 40 120 35 170 90"
            stroke={isWait ? "#7d4b00" : "#0f3d27"}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M45 5C90 35 135 28 175 72"
            stroke={isWait ? "#e8a317" : "#3f9b5b"}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>

        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-wide text-soil-muted">
              {cropName} • {mandiName}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-display text-4xl font-extrabold leading-none tracking-tight text-forest">
                <CountUpNumber
                  value={Math.round(currentPrice)}
                  prefix="₹"
                  startRatio={0.85}
                />
              </span>
              <span className="text-sm font-semibold text-soil-muted">
                {t(lang, "per_quintal")}
              </span>
            </div>

            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-cream-card/90 px-2.5 py-1 text-xs font-bold shadow-soil-sm">
              {is7dUp ? (
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-leaf-dark" aria-hidden="true" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5 shrink-0 text-terracotta" aria-hidden="true" />
              )}
              <span className="text-soil-muted">{t(lang, "last_7d_change")}:</span>
              <span className={is7dUp ? "text-leaf-dark" : "text-terracotta"}>
                {is7dUp ? "+" : ""}
                {change7dPct.toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-center rounded-[20px] border border-soil-border/80 bg-cream-card/95 px-3 py-2 shadow-soil-sm">
            <ConfidenceGauge level={advice.confidence} isWait={isWait} />
            <div className="mt-0.5 flex items-center gap-1 text-xs font-extrabold text-forest">
              <ConfidenceIcon
                className={`h-3.5 w-3.5 shrink-0 ${
                  advice.confidence === "High"
                    ? "text-leaf-dark"
                    : advice.confidence === "Medium"
                    ? "text-turmeric-dark"
                    : "text-soil-muted"
                }`}
                aria-hidden="true"
              />
              <span>{t(lang, confidenceKey)}</span>
            </div>
            <span className="text-[10px] font-semibold text-soil-muted">
              {t(lang, "confidence_label")}
            </span>
          </div>
        </div>

        <div
          className={`relative mt-4 flex flex-col gap-3 rounded-[24px] border p-4 shadow-soil-sm sm:flex-row sm:items-center sm:justify-between ${
            isWait
              ? "border-turmeric/60 bg-cream-card/95"
              : "border-leaf/50 bg-cream-card/95"
          }`}
        >
          <div className="flex items-center gap-3.5">
            <motion.div
              animate={
                prefersReduced
                  ? undefined
                  : isWait
                  ? { scale: [1, 1.07, 1] }
                  : { y: [0, -3, 0] }
              }
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl shadow-soil-sm ${
                isWait
                  ? "bg-turmeric text-forest-deep"
                  : "bg-forest text-cream"
              }`}
            >
              {isWait ? (
                <Clock className="h-7 w-7" strokeWidth={2.2} aria-hidden="true" />
              ) : (
                <ArrowUpRight className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
              )}
            </motion.div>

            <div className="min-w-0">
              <div
                className={`font-display text-3xl font-extrabold leading-tight tracking-tight ${
                  isWait ? "text-turmeric-dark" : "text-forest"
                }`}
              >
                {isWait ? t(lang, "action_wait") : t(lang, "action_sell_now")}
              </div>
              {advice.peak_date && isWait ? (
                <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs font-bold text-soil-muted">
                  <span>{t(lang, "peak_estimate_label")}:</span>
                  <span className="text-soil">
                    ~₹{Math.round(advice.peak_price).toLocaleString("en-IN")}
                  </span>
                  <span className="whitespace-nowrap">
                    ({formatShortDateLocalized(advice.peak_date, lang)})
                  </span>
                </div>
              ) : null}
            </div>
          </div>

          <motion.button
            type="button"
            onClick={onToggleAudio}
            whileTap={prefersReduced ? undefined : { scale: 0.97 }}
            className={`inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-bold shadow-soil-sm transition-colors ${
              isPlaying
                ? "bg-forest-deep text-cream ring-2 ring-turmeric"
                : "bg-forest text-cream hover:bg-forest-deep"
            }`}
            aria-label={isPlaying ? t(lang, "stop_audio") : t(lang, "listen_advice")}
          >
            {isPlaying ? (
              <>
                <SoundWaveBars active={isPlaying} reduced={Boolean(prefersReduced)} />
                <span>{t(lang, "stop_audio")}</span>
                <Square className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
              </>
            ) : (
              <>
                <Volume2 className="h-5 w-5 shrink-0 text-turmeric" strokeWidth={2.1} aria-hidden="true" />
                <span className="whitespace-nowrap">{t(lang, "listen_advice")}</span>
              </>
            )}
          </motion.button>
        </div>

        <p className="relative mt-3.5 text-base font-medium leading-relaxed text-soil">
          {reasonText}
        </p>

        {advice.confidence_downgraded_by_backtest ? (
          <p className="relative mt-3 rounded-2xl border border-soil-border bg-cream-card/90 px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-soil-muted">
            {t(lang, "confidence_downgraded_note")}
          </p>
        ) : null}
      </section>

      {advice.better_nearby_mandi ? (
        <section className="flex items-start gap-3.5 rounded-[26px] bg-forest p-4.5 text-cream shadow-soil-md">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-turmeric text-forest-deep">
            <TrendingUp className="h-5 w-5" strokeWidth={2.3} aria-hidden="true" />
          </span>
          <div className="min-w-0 text-sm leading-relaxed">
            <p className="text-xs font-extrabold uppercase tracking-wider text-turmeric">
              {t(lang, "better_mandi_banner_title")}
            </p>
            <p className="mt-1 text-[15px] font-medium text-cream">
              {t(lang, "better_mandi_tip", {
                mandi: localizedName(advice.better_nearby_mandi.name, lang),
                km: advice.better_nearby_mandi.distance_km,
                price: Math.round(advice.better_nearby_mandi.current_price),
                gain: Math.round(advice.better_nearby_mandi.net_gain),
              })}
            </p>
          </div>
        </section>
      ) : null}
    </div>
  );
}
