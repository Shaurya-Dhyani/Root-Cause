"use client";

import { m as motion, useInView, useReducedMotion } from "framer-motion";
import { useMemo, useRef } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatShortDateLocalized, t, type LangCode } from "../i18n";
import type { ForecastPoint, HistoryPoint } from "../types/market";

interface PriceChartProps {
  history: HistoryPoint[];
  forecast: ForecastPoint[];
  lang: LangCode;
}

interface ChartDatum {
  date: string;
  label: string;
  historyPrice?: number;
  forecastPrice?: number;
  band?: [number, number];
}

interface CustomTooltipPayload {
  dataKey?: string;
  value?: unknown;
  payload?: ChartDatum;
}

function CustomChartTooltip({
  active,
  payload,
  lang,
}: {
  active?: boolean;
  payload?: CustomTooltipPayload[];
  lang: LangCode;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const dateLabel = payload[0]?.payload?.label ?? "";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.14 }}
      className="rounded-2xl border border-soil-border bg-cream-card px-3.5 py-2.5 text-xs shadow-soil-md"
    >
      <div className="mb-1 font-bold text-forest">{dateLabel}</div>
      <div className="space-y-0.5">
        {payload.map((entry, idx) => {
          if (entry.value === undefined || entry.value === null) return null;
          if (Array.isArray(entry.value)) {
            return (
              <div key={idx} className="flex items-center justify-between gap-3 text-soil-muted">
                <span>{t(lang, "legend_band")}:</span>
                <span className="font-bold text-soil">
                  ₹{Math.round(Number(entry.value[0])).toLocaleString("en-IN")} – ₹
                  {Math.round(Number(entry.value[1])).toLocaleString("en-IN")}
                </span>
              </div>
            );
          }
          const isHist = entry.dataKey === "historyPrice";
          return (
            <div key={idx} className="flex items-center justify-between gap-3">
              <span className={isHist ? "font-semibold text-soil" : "font-semibold text-leaf-dark"}>
                {isHist ? t(lang, "legend_history") : t(lang, "legend_forecast")}:
              </span>
              <span className="font-extrabold text-forest">
                ₹{Math.round(Number(entry.value)).toLocaleString("en-IN")}
              </span>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}

function TodayMarkerLabel({
  viewBox,
  labelText,
  active,
  reduced,
}: {
  viewBox?: { x?: number; y?: number };
  labelText: string;
  active: boolean;
  reduced: boolean;
}) {
  const x = viewBox?.x ?? 0;
  const y = (viewBox?.y ?? 0) + 12;

  return (
    <g transform={`translate(${x}, ${y})`}>
      {active && !reduced ? (
        <motion.circle
          cx={0}
          cy={14}
          r={6}
          fill="#e8a317"
          initial={{ scale: 0.9, opacity: 0.85 }}
          animate={{ scale: 2.6, opacity: 0 }}
          transition={{ duration: 1.1, ease: "easeOut" }}
        />
      ) : null}
      <circle cx={0} cy={14} r={4.5} fill="#e8a317" stroke="#0f3d27" strokeWidth={1.6} />
      <rect x={-22} y={-8} width={44} height={17} rx={8.5} fill="#0f3d27" />
      <text x={0} y={3.5} textAnchor="middle" fill="#fbf6ea" fontSize={10} fontWeight={700}>
        {labelText}
      </text>
    </g>
  );
}

export default function PriceChart({ history, forecast, lang }: PriceChartProps) {
  const prefersReduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInView(sectionRef, { once: true, amount: 0.2 });
  const chartActive = Boolean(prefersReduced || inView);

  const horizonCount = Math.min(21, forecast.length);

  const { data, splitDate, yMin, yMax } = useMemo(() => {
    const recentHistory = history.slice(-60);
    const points: ChartDatum[] = recentHistory.map((pt, idx) => {
      const isLastHistory = idx === recentHistory.length - 1;
      return {
        date: pt.date,
        label: formatShortDateLocalized(pt.date, lang),
        historyPrice: pt.price,
        forecastPrice: isLastHistory ? pt.price : undefined,
        band: isLastHistory ? [pt.price, pt.price] : undefined,
      };
    });

    for (const pt of forecast.slice(0, 21)) {
      points.push({
        date: pt.date,
        label: formatShortDateLocalized(pt.date, lang),
        forecastPrice: pt.yhat,
        band: [pt.yhat_lower, pt.yhat_upper],
      });
    }

    const vals: number[] = [];
    for (const p of points) {
      if (p.historyPrice !== undefined) vals.push(p.historyPrice);
      if (p.forecastPrice !== undefined) vals.push(p.forecastPrice);
      if (p.band) {
        vals.push(p.band[0], p.band[1]);
      }
    }
    const minV = vals.length > 0 ? Math.min(...vals) : 0;
    const maxV = vals.length > 0 ? Math.max(...vals) : 100;
    const pad = Math.max(60, Math.round((maxV - minV) * 0.14));

    const split =
      recentHistory.length > 0
        ? formatShortDateLocalized(recentHistory[recentHistory.length - 1].date, lang)
        : "";

    return {
      data: points,
      splitDate: split,
      yMin: Math.max(0, Math.floor((minV - pad) / 50) * 50),
      yMax: Math.ceil((maxV + pad) / 50) * 50,
    };
  }, [forecast, history, lang]);

  return (
    <section
      ref={sectionRef}
      className="rounded-[28px] border border-soil-border bg-cream-card p-5 shadow-soil-md"
    >
      <div className="mb-3">
        <h2 className="font-display text-xl font-bold leading-snug text-forest">
          {t(lang, "chart_title", { days: horizonCount })}
        </h2>
        <p className="mt-0.5 text-sm text-soil-muted">
          {t(lang, "chart_subtitle", { days: horizonCount })}
        </p>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-soil">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-[3px] w-5 rounded-full bg-soil" />
          {t(lang, "legend_history")}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-5 border-t-[3px] border-dashed border-leaf-dark" />
          {t(lang, "legend_forecast")}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-5 rounded border border-leaf/60 bg-leaf-soft" />
          {t(lang, "legend_band")}
        </span>
      </div>

      <motion.div
        initial={prefersReduced ? false : { opacity: 0.7 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.45 }}
        className="h-64 w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 20, right: 12, left: 0, bottom: 6 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5dcc9" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: "#6c4f37", fontSize: 11, fontWeight: 600 }}
              minTickGap={30}
              stroke="#dfd3be"
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#6c4f37", fontSize: 11, fontWeight: 600 }}
              width={54}
              stroke="#dfd3be"
              tickLine={false}
              axisLine={false}
              domain={[yMin, yMax]}
              tickFormatter={(v: number) => `₹${Math.round(v)}`}
            />
            <Tooltip
              content={<CustomChartTooltip lang={lang} />}
              cursor={{ stroke: "#3f9b5b", strokeWidth: 1.5, strokeDasharray: "3 3" }}
            />
            {splitDate ? (
              <ReferenceLine
                x={splitDate}
                stroke="#e8a317"
                strokeDasharray="4 4"
                strokeWidth={1.8}
                label={
                  <TodayMarkerLabel
                    labelText={t(lang, "today_marker")}
                    active={chartActive}
                    reduced={Boolean(prefersReduced)}
                  />
                }
              />
            ) : null}
            <Area
              type="monotone"
              dataKey="band"
              stroke="none"
              fill="#3f9b5b"
              fillOpacity={chartActive ? 0.2 : 0}
              isAnimationActive={!prefersReduced && chartActive}
              animationDuration={550}
              animationEasing="ease-out"
            />
            <Line
              type="monotone"
              dataKey="historyPrice"
              stroke="#4a3321"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5, fill: "#4a3321", stroke: "#fbf6ea", strokeWidth: 2 }}
              isAnimationActive={!prefersReduced && chartActive}
              animationDuration={550}
              animationEasing="ease-out"
            />
            <Line
              type="monotone"
              dataKey="forecastPrice"
              stroke="#1d6b39"
              strokeWidth={3}
              strokeDasharray="6 4"
              dot={false}
              activeDot={{ r: 5, fill: "#1d6b39", stroke: "#fbf6ea", strokeWidth: 2 }}
              isAnimationActive={!prefersReduced && chartActive}
              animationDuration={600}
              animationBegin={prefersReduced ? 0 : 180}
              animationEasing="ease-out"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </motion.div>
    </section>
  );
}
