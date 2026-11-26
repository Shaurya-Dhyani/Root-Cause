"use client";

import { CheckCircle2, Info } from "lucide-react";
import { formatINR, t, type LangCode } from "../i18n";
import type { BacktestMetrics } from "../types/market";

interface BacktestPanelProps {
  backtest: BacktestMetrics;
  lang: LangCode;
}

export default function BacktestPanel({ backtest, lang }: BacktestPanelProps) {
  const prophetMae = Math.round(backtest.models.prophet.mae);
  const rows = [
    {
      id: "prophet",
      label: t(lang, "model_prophet"),
      mae: backtest.models.prophet.mae,
      mape: backtest.models.prophet.mape,
      highlight: backtest.prophet_beats_baselines,
    },
    {
      id: "ma7",
      label: t(lang, "model_ma7"),
      mae: backtest.models.ma7.mae,
      mape: backtest.models.ma7.mape,
      highlight: false,
    },
    {
      id: "naive",
      label: t(lang, "model_naive"),
      mae: backtest.models.naive.mae,
      mape: backtest.models.naive.mape,
      highlight: false,
    },
  ];

  return (
    <section className="rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-sm">
      <div className="mb-3">
        <h2 className="text-lg font-bold leading-snug text-slate-950">
          {t(lang, "accuracy_title")}
        </h2>
        <p className="mt-0.5 text-sm font-medium leading-relaxed text-slate-700">
          {t(lang, "accuracy_subtitle")}
        </p>
      </div>

      <div
        className={`mb-3 flex items-start gap-2.5 rounded-xl border p-3.5 text-sm font-bold leading-relaxed ${
          backtest.prophet_beats_baselines
            ? "border-emerald-700 bg-emerald-50 text-emerald-950"
            : "border-amber-700 bg-amber-50 text-amber-950"
        }`}
      >
        {backtest.prophet_beats_baselines ? (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-800" aria-hidden="true" />
        ) : (
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
        )}
        <span>
          {backtest.prophet_beats_baselines
            ? t(lang, "beats_baselines_yes", { amount: prophetMae })
            : t(lang, "beats_baselines_no", { amount: prophetMae })}
        </span>
      </div>

      <div>
        <p className="mb-2 text-[11px] font-semibold leading-snug text-slate-600">
          {t(lang, "accuracy_details_label")}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {rows.map((r) => (
            <div
              key={r.id}
              className={`rounded-xl border p-2.5 text-center ${
                r.highlight
                  ? "border-emerald-600/60 bg-emerald-50/60"
                  : "border-slate-200 bg-slate-50/80"
              }`}
            >
              <div className="break-words text-xs font-bold leading-snug text-slate-700">
                {r.label}
              </div>
              <div className="mt-1 text-sm font-extrabold leading-snug text-slate-900">
                {formatINR(r.mae)}
              </div>
              <div className="text-[11px] font-medium leading-snug text-slate-600">
                {t(lang, "avg_error")} ({r.mape.toFixed(1)}%)
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
