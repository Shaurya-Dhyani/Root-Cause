"use client";

import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Minus,
  ShieldAlert,
  ShieldCheck,
  Square,
  TrendingUp,
  Volume2,
} from "lucide-react";
import { formatINR, localizedName, t, type LangCode } from "../i18n";
import type { AdviceOutput, NearbyMandi } from "../types/market";

interface AdviceCardProps {
  advice: AdviceOutput;
  cropName: string;
  mandiName: string;
  currentPrice: number;
  change7dPct: number;
  nearbyMandis?: NearbyMandi[];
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
  nearbyMandis = [],
  lang,
  isPlaying,
  onToggleAudio,
}: AdviceCardProps) {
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

  const confidenceBadgeStyle =
    advice.confidence === "High"
      ? "bg-emerald-900 text-white border-emerald-950"
      : advice.confidence === "Medium"
      ? "bg-amber-900 text-white border-amber-950"
      : "bg-slate-800 text-white border-slate-950";

  const roundedChange7d = Number(change7dPct.toFixed(1));
  const isUp7d = roundedChange7d > 0;
  const isDown7d = roundedChange7d < 0;

  const betterMandi =
    advice.better_nearby_mandi && Math.round(advice.better_nearby_mandi.net_gain) > 0
      ? advice.better_nearby_mandi
      : null;
  const hasAnyPositiveNearby = nearbyMandis.some((m) => Math.round(m.net_gain) > 0);

  return (
    <div className="space-y-3">
      <section
        className={`rounded-2xl border-[3px] p-5 shadow-md ${
          isWait
            ? "border-amber-700 bg-amber-50 text-slate-950"
            : "border-emerald-800 bg-emerald-50 text-slate-950"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold leading-snug tracking-wide text-slate-700">
              {cropName} • {mandiName}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="text-3xl font-extrabold leading-tight text-slate-950">
                {formatINR(currentPrice)}
              </span>
              <span className="text-sm font-semibold leading-snug text-slate-700">
                / {t(lang, "per_quintal")}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs font-semibold leading-snug text-slate-700">
              <span>{t(lang, "last_7d_change")}:</span>
              <span
                className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-extrabold ${
                  isUp7d
                    ? "bg-emerald-100 text-emerald-800"
                    : isDown7d
                    ? "bg-rose-100 text-rose-800"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {isUp7d ? (
                  <ArrowUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : isDown7d ? (
                  <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Minus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {isUp7d ? "+" : ""}
                  {roundedChange7d.toFixed(1)}%
                </span>
              </span>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold leading-snug ${confidenceBadgeStyle}`}
          >
            <ConfidenceIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {t(lang, "confidence_label")}: {t(lang, confidenceKey)}
            </span>
          </span>
        </div>

        <div
          className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 p-4 ${
            isWait
              ? "border-amber-800 bg-amber-200/80"
              : "border-emerald-800 bg-emerald-200/80"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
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
            <div className="min-w-0">
              <div className="text-2xl font-black leading-snug tracking-tight text-slate-950">
                {isWait ? t(lang, "action_wait") : t(lang, "action_sell_now")}
              </div>
              {advice.peak_date && isWait ? (
                <div className="text-xs font-bold leading-snug text-slate-800">
                  ~{formatINR(advice.peak_price)} ({advice.peak_date})
                </div>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleAudio}
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl border-2 border-slate-900 bg-slate-950 px-3.5 py-2.5 text-sm font-bold leading-snug text-white shadow-sm active:scale-[0.98]"
            aria-label={isPlaying ? t(lang, "stop_audio") : t(lang, "listen_advice")}
          >
            {isPlaying ? (
              <>
                <Square className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
                <span>{t(lang, "stop_audio")}</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t(lang, "listen_advice")}</span>
              </>
            )}
          </button>
        </div>

        <p className="mt-3 text-base font-semibold leading-relaxed text-slate-900">
          {reasonText}
        </p>

        {advice.confidence_downgraded_by_backtest ? (
          <p className="mt-2.5 rounded-lg border border-slate-400 bg-white/80 px-3 py-2 text-xs font-semibold leading-relaxed text-slate-800">
            {t(lang, "confidence_downgraded_note")}
          </p>
        ) : null}
      </section>

      {betterMandi ? (
        <section className="flex items-start gap-3 rounded-2xl border-2 border-emerald-800 bg-emerald-900 p-4 text-white shadow-sm">
          <TrendingUp className="mt-0.5 h-6 w-6 shrink-0 text-emerald-200" aria-hidden="true" />
          <div className="min-w-0 text-sm leading-relaxed">
            <p className="font-extrabold tracking-wide text-emerald-200">
              {t(lang, "better_mandi_banner_title")}
            </p>
            <p className="mt-1 font-semibold text-white">
              {t(lang, "better_mandi_tip", {
                mandi: localizedName(betterMandi.name, lang),
                km: betterMandi.distance_km,
                price: Math.round(betterMandi.current_price),
                gain: Math.round(betterMandi.net_gain),
              })}
            </p>
          </div>
        </section>
      ) : !hasAnyPositiveNearby && nearbyMandis.length > 0 ? (
        <section className="flex items-center gap-2.5 rounded-2xl border-2 border-slate-300 bg-slate-100 px-4 py-3 text-slate-800 shadow-sm">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-800" aria-hidden="true" />
          <p className="text-sm font-semibold leading-relaxed">
            {t(lang, "no_better_mandi_banner")}
          </p>
        </section>
      ) : null}
    </div>
  );
}
