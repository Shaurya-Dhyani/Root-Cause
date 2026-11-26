"use client";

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
import { t, type LangCode } from "../i18n";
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

function formatShortDate(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  return `${d} ${months[m] ?? parts[1]}`;
}

export default function PriceChart({ history, forecast, lang }: PriceChartProps) {
  const recentHistory = history.slice(-60);
  const data: ChartDatum[] = recentHistory.map((pt, idx) => {
    const isLastHistory = idx === recentHistory.length - 1;
    return {
      date: pt.date,
      label: formatShortDate(pt.date),
      historyPrice: pt.price,
      forecastPrice: isLastHistory ? pt.price : undefined,
      band: isLastHistory ? [pt.price, pt.price] : undefined,
    };
  });

  for (const pt of forecast.slice(0, 21)) {
    data.push({
      date: pt.date,
      label: formatShortDate(pt.date),
      forecastPrice: pt.yhat,
      band: [pt.yhat_lower, pt.yhat_upper],
    });
  }

  const splitDate =
    recentHistory.length > 0 ? formatShortDate(recentHistory[recentHistory.length - 1].date) : "";

  return (
    <section className="rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-sm">
      <div className="mb-3">
        <h2 className="text-lg font-bold text-slate-950">{t(lang, "chart_title")}</h2>
        <p className="text-sm font-medium text-slate-700">{t(lang, "chart_subtitle")}</p>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-800">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-1 w-5 rounded bg-slate-900" />
          {t(lang, "legend_history")}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-5 border-t-[3px] border-dashed border-emerald-700" />
          {t(lang, "legend_forecast")}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-5 rounded border border-emerald-600 bg-emerald-200" />
          {t(lang, "legend_band")}
        </span>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
            <XAxis
              dataKey="label"
              tick={{ fill: "#1e293b", fontSize: 11, fontWeight: 600 }}
              minTickGap={28}
              stroke="#64748b"
            />
            <YAxis
              tick={{ fill: "#1e293b", fontSize: 11, fontWeight: 600 }}
              width={54}
              stroke="#64748b"
              domain={["auto", "auto"]}
              tickFormatter={(v: number) => `₹${Math.round(v)}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#ffffff",
                borderColor: "#334155",
                borderWidth: 2,
                borderRadius: "12px",
                fontSize: "13px",
                fontWeight: 600,
              }}
              formatter={(value: unknown, name: string) => {
                if (Array.isArray(value)) {
                  return [
                    `₹${Math.round(Number(value[0]))} – ₹${Math.round(Number(value[1]))}`,
                    t(lang, "legend_band"),
                  ];
                }
                const label =
                  name === "historyPrice"
                    ? t(lang, "legend_history")
                    : t(lang, "legend_forecast");
                return [`₹${Math.round(Number(value))}`, label];
              }}
            />
            {splitDate ? (
              <ReferenceLine
                x={splitDate}
                stroke="#475569"
                strokeDasharray="4 4"
                strokeWidth={1.5}
              />
            ) : null}
            <Area
              type="monotone"
              dataKey="band"
              stroke="none"
              fill="#86efac"
              fillOpacity={0.5}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="historyPrice"
              stroke="#0f172a"
              strokeWidth={2.5}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="forecastPrice"
              stroke="#15803d"
              strokeWidth={3}
              strokeDasharray="6 4"
              dot={false}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
