"use client";

import { Bell, BellRing, Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { t, type LangCode } from "../i18n";
import type { PriceAlertRule } from "../types/market";

interface PriceAlertCardProps {
  cropId: string;
  cropName: string;
  mandiId: string;
  mandiName: string;
  stateId: string;
  currentPrice: number;
  lang: LangCode;
  existingAlert: PriceAlertRule | null;
  onSaveAlert: (rule: PriceAlertRule | null) => void;
}

export default function PriceAlertCard({
  cropId,
  cropName,
  mandiId,
  mandiName,
  stateId,
  currentPrice,
  lang,
  existingAlert,
  onSaveAlert,
}: PriceAlertCardProps) {
  const defaultTarget = Math.round((currentPrice * 1.05) / 50) * 50;
  const [targetPrice, setTargetPrice] = useState<number>(
    existingAlert?.target_price ?? defaultTarget
  );

  useEffect(() => {
    setTargetPrice(existingAlert?.target_price ?? defaultTarget);
  }, [existingAlert, defaultTarget]);

  const isEnabled = Boolean(existingAlert?.enabled);

  const handleToggle = () => {
    if (isEnabled) {
      onSaveAlert(null);
    } else {
      onSaveAlert({
        id: `${cropId}_${mandiId}`,
        crop_id: cropId,
        mandi_id: mandiId,
        state_id: stateId,
        target_price: Math.max(100, Math.round(targetPrice)),
        enabled: true,
        created_at: new Date().toISOString(),
      });
    }
  };

  const adjustTarget = (delta: number) => {
    const next = Math.max(100, Math.round(targetPrice + delta));
    setTargetPrice(next);
    if (isEnabled) {
      onSaveAlert({
        id: `${cropId}_${mandiId}`,
        crop_id: cropId,
        mandi_id: mandiId,
        state_id: stateId,
        target_price: next,
        enabled: true,
        created_at: existingAlert?.created_at ?? new Date().toISOString(),
      });
    }
  };

  return (
    <section className="rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-2.5">
        {isEnabled ? (
          <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-emerald-800" aria-hidden="true" />
        ) : (
          <Bell className="mt-0.5 h-5 w-5 shrink-0 text-slate-700" aria-hidden="true" />
        )}
        <div className="min-w-0">
          <h2 className="text-lg font-bold leading-snug text-slate-950">{t(lang, "alert_title")}</h2>
          <p className="mt-0.5 text-sm font-medium leading-relaxed text-slate-700">
            {t(lang, "alert_desc", { crop: cropName, mandi: mandiName })}
          </p>
        </div>
      </div>

      <div className="mt-3">
        <label
          htmlFor="alert-target-input"
          className="block text-xs font-bold uppercase tracking-wide text-slate-700"
        >
          {t(lang, "alert_target_label")}
        </label>
        <div className="mt-1.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => adjustTarget(-50)}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-slate-400 bg-slate-100 text-slate-950 active:bg-slate-200"
            aria-label="Decrease target price by 50"
          >
            <Minus className="h-5 w-5" />
          </button>
          <input
            id="alert-target-input"
            type="number"
            min={100}
            step={50}
            value={targetPrice}
            onChange={(e) => setTargetPrice(Number(e.target.value) || 0)}
            className="h-12 w-full rounded-xl border-2 border-slate-400 bg-white px-3 text-center text-lg font-extrabold text-slate-950"
          />
          <button
            type="button"
            onClick={() => adjustTarget(50)}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-slate-400 bg-slate-100 text-slate-950 active:bg-slate-200"
            aria-label="Increase target price by 50"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={handleToggle}
        className={`mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-bold transition-colors ${
          isEnabled
            ? "border-emerald-900 bg-emerald-800 text-white"
            : "border-slate-900 bg-slate-100 text-slate-950"
        }`}
      >
        {isEnabled ? (
          <>
            <BellRing className="h-5 w-5" aria-hidden="true" />
            <span>{t(lang, "alert_active", { target: targetPrice })}</span>
          </>
        ) : (
          <>
            <Bell className="h-5 w-5" aria-hidden="true" />
            <span>{t(lang, "alert_enable")}</span>
          </>
        )}
      </button>
    </section>
  );
}
