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
import { formatINR, t, type LangCode } from "../i18n";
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
  const displayedForecast = forecast.slice(0, 21);
  const forecastDays = displayedForecast.length || 21;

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

  for (const pt of displayedForecast) {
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
        <h2 className="text-lg font-bold leading-snug text-slate-950">
          {t(lang, "chart_title", { days: forecastDays })}
        </h2>
        <p className="mt-0.5 text-sm font-medium leading-relaxed text-slate-700">
          {t(lang, "chart_subtitle", { days: forecastDays })}
        </p>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold leading-snug text-slate-800">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-1 w-5 rounded bg-slate-500" />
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
          <ComposedChart data={data} margin={{ top: 24, right: 12, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
            <XAxis
              dataKey="label"
              tick={{ fill: "#1e293b", fontSize: 11, fontWeight: 600 }}
              minTickGap={28}
              stroke="#64748b"
            />
            <YAxis
              tick={{ fill: "#1e293b", fontSize: 11, fontWeight: 600 }}
              width={64}
              stroke="#64748b"
              domain={["auto", "auto"]}
              tickFormatter={(v: number) => formatINR(v)}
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
                    `${formatINR(Number(value[0]))} – ${formatINR(Number(value[1]))}`,
                    t(lang, "legend_band"),
                  ];
                }
                const label =
                  name === "historyPrice"
                    ? t(lang, "legend_history")
                    : t(lang, "legend_forecast");
                return [formatINR(Number(value)), label];
              }}
            />
            {splitDate ? (
              <ReferenceLine
                x={splitDate}
                stroke="#475569"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{
                  value: t(lang, "chart_today"),
                  position: "top",
                  fill: "#334155",
                  fontSize: 11,
                  fontWeight: 700,
                }}
              />
            ) : null}
            <Area
              type="monotone"
              dataKey="band"
              stroke="none"
              fill="#86efac"
              fillOpacity={0.45}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="historyPrice"
              stroke="#64748b"
              strokeWidth={2}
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
