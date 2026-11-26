"use client";

import { m as motion, useReducedMotion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, MapPin } from "lucide-react";
import {
  formatSignedRupees,
  localizedDistrict,
  localizedName,
  t,
  type LangCode,
} from "../i18n";
import type { NearbyMandi } from "../types/market";

interface NearbyMandisListProps {
  mandis: NearbyMandi[];
  lang: LangCode;
}

export default function NearbyMandisList({ mandis, lang }: NearbyMandisListProps) {
  const prefersReduced = useReducedMotion();

  if (!mandis || mandis.length === 0) return null;

  return (
    <section className="rounded-[28px] border border-soil-border bg-cream-card p-5 shadow-soil-md">
      <div className="mb-3.5">
        <h2 className="font-display text-xl font-bold leading-snug text-forest">
          {t(lang, "nearby_title")}
        </h2>
        <p className="mt-0.5 text-sm text-soil-muted">{t(lang, "nearby_subtitle")}</p>
      </div>

      <div className="space-y-2.5">
        {mandis.map((m, idx) => {
          const isPositiveNet = m.net_gain > 0;
          const isLoss = m.net_gain < 0;

          return (
            <motion.div
              key={m.mandi_id}
              initial={prefersReduced ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: prefersReduced ? 0 : 0.36,
                delay: prefersReduced ? 0 : idx * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`flex min-h-[68px] items-center justify-between gap-3 rounded-[22px] border px-4 py-3 ${
                m.is_better
                  ? "border-leaf/60 bg-leaf-soft/75"
                  : isLoss
                  ? "border-terracotta/20 bg-terracotta-soft/35"
                  : "border-soil-border bg-cream"
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-base font-extrabold text-forest">
                    {localizedName(m.name, lang)}
                  </span>
                  {m.is_better ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-forest px-2.5 py-0.5 text-[11px] font-bold text-cream">
                      <ArrowUpRight className="h-3 w-3 shrink-0 text-turmeric" aria-hidden="true" />
                      <span>{t(lang, "better_price_badge")}</span>
                    </span>
                  ) : null}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-soil-muted">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t(lang, "distance_km", { km: m.distance_km })}</span>
                  </span>
                  <span aria-hidden="true">•</span>
                  <span>{localizedDistrict(m.district, lang)}</span>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <div className="font-display text-lg font-extrabold text-forest">
                  ₹{Math.round(m.current_price).toLocaleString("en-IN")}
                </div>
                <div
                  className={`mt-0.5 inline-flex items-center justify-end gap-1 text-xs font-bold ${
                    isPositiveNet
                      ? "text-leaf-dark"
                      : isLoss
                      ? "text-terracotta"
                      : "text-soil-muted"
                  }`}
                >
                  {isPositiveNet ? (
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : isLoss ? (
                    <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : null}
                  <span>{formatSignedRupees(m.net_gain)}</span>
                  <span className="font-semibold">
                    {isPositiveNet ? t(lang, "net_gain") : t(lang, "net_loss")}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
