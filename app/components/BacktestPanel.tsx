"use client";

import { m as motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Info } from "lucide-react";
import { t, type LangCode } from "../i18n";
import type { BacktestMetrics } from "../types/market";
import { CountUpNumber } from "./MotionPrimitives";

interface BacktestPanelProps {
  backtest: BacktestMetrics;
  lang: LangCode;
}

export default function BacktestPanel({ backtest, lang }: BacktestPanelProps) {
  const prefersReduced = useReducedMotion();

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

  const maxMape = Math.max(0.5, ...rows.map((r) => r.mape));

  return (
    <section className="rounded-[28px] border border-soil-border bg-cream-card p-5 shadow-soil-md">
      <div className="mb-3">
        <h2 className="font-display text-xl font-bold leading-snug text-forest">
          {t(lang, "accuracy_title")}
        </h2>
        <p className="mt-0.5 text-sm text-soil-muted">{t(lang, "accuracy_subtitle")}</p>
      </div>

      <div
        className={`mb-4 flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs font-bold leading-relaxed ${
          backtest.prophet_beats_baselines
            ? "border-leaf/40 bg-leaf-soft/75 text-forest"
            : "border-turmeric/50 bg-turmeric-soft text-turmeric-dark"
        }`}
      >
        {backtest.prophet_beats_baselines ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-leaf-dark" aria-hidden="true" />
        ) : (
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-turmeric-dark" aria-hidden="true" />
        )}
        <span>
          {backtest.prophet_beats_baselines
            ? t(lang, "beats_baselines_yes")
            : t(lang, "beats_baselines_no")}
        </span>
      </div>

      <div className="space-y-3.5" role="list" aria-label={t(lang, "accuracy_title")}>
        {rows.map((r, idx) => {
          const ratio = Math.max(0.12, Math.min(1, r.mape / maxMape));
          return (
            <div key={r.id} role="listitem" className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className={`font-bold ${r.highlight ? "text-forest" : "text-soil"}`}>
                  {r.label}
                </span>
                <span className="shrink-0 text-xs font-semibold text-soil-muted">
                  <span className="font-display text-sm font-extrabold text-forest">
                    <CountUpNumber
                      value={r.mape}
                      decimals={1}
                      suffix="%"
                      startRatio={0}
                    />
                  </span>{" "}
                  • {t(lang, "avg_error")}: ₹{Math.round(r.mae)}
                </span>
              </div>

              <div className="h-3.5 w-full overflow-hidden rounded-full bg-oat">
                <motion.div
                  initial={prefersReduced ? { scaleX: ratio } : { scaleX: 0 }}
                  whileInView={{ scaleX: ratio }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: prefersReduced ? 0 : 0.55,
                    delay: prefersReduced ? 0 : idx * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ transformOrigin: "left center" }}
                  className={`h-full w-full rounded-full ${
                    r.id === "prophet"
                      ? r.highlight
                        ? "bg-gradient-to-r from-leaf to-forest"
                        : "bg-turmeric"
                      : "bg-soil-muted/55"
                  }`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
