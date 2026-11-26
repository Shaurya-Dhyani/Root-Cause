"use client";

import { ArrowUpRight, MapPin } from "lucide-react";
import { localizedName, t, type LangCode } from "../i18n";
import type { NearbyMandi } from "../types/market";

interface NearbyMandisListProps {
  mandis: NearbyMandi[];
  lang: LangCode;
}

export default function NearbyMandisList({ mandis, lang }: NearbyMandisListProps) {
  if (!mandis || mandis.length === 0) return null;

  return (
    <section className="rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-sm">
      <div className="mb-3">
        <h2 className="text-lg font-bold text-slate-950">{t(lang, "nearby_title")}</h2>
        <p className="text-sm font-medium text-slate-700">{t(lang, "nearby_subtitle")}</p>
      </div>

      <div className="space-y-2.5">
        {mandis.map((m) => {
          const isPositiveNet = m.net_gain > 0;
          return (
            <div
              key={m.mandi_id}
              className={`flex min-h-[60px] items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-3 ${
                m.is_better
                  ? "border-emerald-700 bg-emerald-50"
                  : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-bold text-slate-950">
                    {localizedName(m.name, lang)}
                  </span>
                  {m.is_better ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-800 px-2.5 py-0.5 text-xs font-bold text-white">
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      {t(lang, "better_price_badge")}
                    </span>
                  ) : null}
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t(lang, "distance_km", { km: m.distance_km })}</span>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <div className="text-base font-extrabold text-slate-950">
                  ₹{Math.round(m.current_price).toLocaleString("en-IN")}
                </div>
                <div
                  className={`text-xs font-bold ${
                    m.is_better
                      ? "text-emerald-800"
                      : isPositiveNet
                      ? "text-slate-700"
                      : "text-rose-800"
                  }`}
                >
                  {m.net_gain >= 0 ? "+" : ""}₹{Math.round(m.net_gain)}{" "}
                  {isPositiveNet ? t(lang, "net_gain") : t(lang, "net_loss")}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
