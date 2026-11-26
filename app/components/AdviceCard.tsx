"use client";

import {
  AlertTriangle,
  BadgeCheck,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Square,
  TrendingUp,
  Volume2,
} from "lucide-react";
import { localizedName, t, type LangCode } from "../i18n";
import type { AdviceOutput } from "../types/market";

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
  const isWait = advice.action === "WAIT";
  const reasonText = t(lang, `reason_${advice.reason_code}`, {
    days: advice.horizon_days,
    pct: Math.abs(advice.expected_change_pct).toFixed(1),
  });

  const confidenceKey = `confidence_${advice.confidence.toLowerCase()}`;
  const ConfidenceIcon =
    advice.confidence === "High"
      ? ShieldCheck
      : advice.confidence === "Medium"
      ? ShieldAlert
      : AlertTriangle;

  const confidenceBadgeStyle =
    advice.confidence === "High"
      ? "bg-emerald-900 text-white border-emerald-950"
      : advice.confidence === "Medium"
      ? "bg-amber-900 text-white border-amber-950"
      : "bg-slate-800 text-white border-slate-950";

  return (
    <div className="space-y-3">
      <section
        className={`rounded-2xl border-[3px] p-5 shadow-md ${
          isWait
            ? "border-amber-700 bg-amber-50 text-slate-950"
            : "border-emerald-800 bg-emerald-50 text-slate-950"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-slate-700">
              {cropName} • {mandiName}
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-950">
                ₹{Math.round(currentPrice).toLocaleString("en-IN")}
              </span>
              <span className="text-sm font-semibold text-slate-700">
                / {t(lang, "per_quintal")}
              </span>
            </div>
            <p className="mt-0.5 text-xs font-semibold text-slate-700">
              {t(lang, "last_7d_change")}:{" "}
              <span className={change7dPct >= 0 ? "text-emerald-800" : "text-rose-800"}>
                {change7dPct >= 0 ? "+" : ""}
                {change7dPct.toFixed(1)}%
              </span>
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${confidenceBadgeStyle}`}
          >
            <ConfidenceIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {t(lang, "confidence_label")}: {t(lang, confidenceKey)}
            </span>
          </span>
        </div>

        <div
          className={`mt-4 flex items-center justify-between gap-3 rounded-xl border-2 p-4 ${
            isWait
              ? "border-amber-800 bg-amber-200/80"
              : "border-emerald-800 bg-emerald-200/80"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white ${
                isWait ? "bg-amber-800" : "bg-emerald-800"
              }`}
            >
              {isWait ? (
                <Clock className="h-7 w-7" aria-hidden="true" />
              ) : (
                <BadgeCheck className="h-7 w-7" aria-hidden="true" />
              )}
            </div>
            <div>
              <div className="text-2xl font-black tracking-tight text-slate-950">
                {isWait ? t(lang, "action_wait") : t(lang, "action_sell_now")}
              </div>
              {advice.peak_date && isWait ? (
                <div className="text-xs font-bold text-slate-800">
                  ~₹{Math.round(advice.peak_price).toLocaleString("en-IN")} ({advice.peak_date})
                </div>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleAudio}
            className="inline-flex min-h-[48px] min-w-[108px] items-center justify-center gap-2 rounded-xl border-2 border-slate-900 bg-slate-950 px-4 py-2.5 text-sm font-bold text-white shadow-sm active:scale-[0.98]"
            aria-label={isPlaying ? t(lang, "stop_audio") : t(lang, "listen_advice")}
          >
            {isPlaying ? (
              <>
                <Square className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>{t(lang, "stop_audio")}</span>
              </>
            ) : (
              <>
                <Volume2 className="h-5 w-5" aria-hidden="true" />
                <span>{t(lang, "listen_advice")}</span>
              </>
            )}
          </button>
        </div>

        <p className="mt-3 text-base font-semibold leading-snug text-slate-900">
          {reasonText}
        </p>

        {advice.confidence_downgraded_by_backtest ? (
          <p className="mt-2 rounded-lg border border-slate-400 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-800">
            {t(lang, "confidence_downgraded_note")}
          </p>
        ) : null}
      </section>

      {advice.better_nearby_mandi ? (
        <section className="flex items-start gap-3 rounded-2xl border-2 border-emerald-800 bg-emerald-900 p-4 text-white shadow-sm">
          <TrendingUp className="mt-0.5 h-6 w-6 shrink-0 text-emerald-200" aria-hidden="true" />
          <div className="text-sm leading-snug">
            <p className="font-extrabold uppercase tracking-wide text-emerald-200">
              {t(lang, "better_mandi_banner_title")}
            </p>
            <p className="mt-1 font-semibold text-white">
              {t(lang, "better_mandi_tip", {
                mandi: localizedName(advice.better_nearby_mandi.name, lang),
                km: advice.better_nearby_mandi.distance_km,
                price: Math.round(advice.better_nearby_mandi.current_price).toLocaleString("en-IN"),
                gain: Math.round(advice.better_nearby_mandi.net_gain).toLocaleString("en-IN"),
              })}
            </p>
          </div>
        </section>
      ) : null}
    </div>
  );
}
