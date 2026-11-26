"use client";

import { CheckCircle2, Info } from "lucide-react";
import { t, type LangCode } from "../i18n";
import type { BacktestMetrics } from "../types/market";

interface BacktestPanelProps {
  backtest: BacktestMetrics;
  lang: LangCode;
}

export default function BacktestPanel({ backtest, lang }: BacktestPanelProps) {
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
        <h2 className="text-lg font-bold text-slate-950">{t(lang, "accuracy_title")}</h2>
        <p className="text-sm font-medium text-slate-700">{t(lang, "accuracy_subtitle")}</p>
      </div>

      <div
        className={`mb-3 flex items-start gap-2 rounded-xl border p-3 text-xs font-bold ${
          backtest.prophet_beats_baselines
            ? "border-emerald-700 bg-emerald-50 text-emerald-950"
            : "border-amber-700 bg-amber-50 text-amber-950"
        }`}
      >
        {backtest.prophet_beats_baselines ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" aria-hidden="true" />
        ) : (
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
        )}
        <span>
          {backtest.prophet_beats_baselines
            ? t(lang, "beats_baselines_yes")
            : t(lang, "beats_baselines_no")}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {rows.map((r) => (
          <div
            key={r.id}
            className={`rounded-xl border p-2.5 text-center ${
              r.highlight
                ? "border-emerald-700 bg-emerald-50"
                : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="text-xs font-bold text-slate-800">{r.label}</div>
            <div className="mt-1 text-base font-extrabold text-slate-950">
              {r.mape.toFixed(1)}%
            </div>
            <div className="text-[11px] font-semibold text-slate-600">
              {t(lang, "avg_error")}: ₹{Math.round(r.mae)}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
