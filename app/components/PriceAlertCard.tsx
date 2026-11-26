"use client";

import { m as motion, useReducedMotion } from "framer-motion";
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
  const prefersReduced = useReducedMotion();
  const defaultTarget = Math.round((currentPrice * 1.05) / 50) * 50;
  const [targetPrice, setTargetPrice] = useState<number>(
    existingAlert?.target_price ?? defaultTarget
  );
  const [ringKey, setRingKey] = useState(0);

  useEffect(() => {
    setTargetPrice(existingAlert?.target_price ?? defaultTarget);
  }, [existingAlert, defaultTarget]);

  const isEnabled = Boolean(existingAlert?.enabled);

  const handleToggle = () => {
    if (isEnabled) {
      onSaveAlert(null);
    } else {
      setRingKey((k) => k + 1);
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
    <section className="rounded-[28px] border border-soil-border bg-cream-card p-5 shadow-soil-md">
      <div className="flex items-start gap-3">
        <motion.span
          key={ringKey}
          animate={
            !prefersReduced && ringKey > 0
              ? { rotate: [0, -18, 16, -12, 8, 0] }
              : undefined
          }
          transition={{ duration: 0.55, ease: "easeInOut" }}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
            isEnabled
              ? "bg-leaf-soft text-leaf-dark"
              : "bg-turmeric-soft text-turmeric-dark"
          }`}
        >
          {isEnabled ? (
            <BellRing className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          ) : (
            <Bell className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          )}
        </motion.span>
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold leading-snug text-forest">
            {t(lang, "alert_title")}
          </h2>
          <p className="mt-0.5 text-sm leading-relaxed text-soil-muted">
            {t(lang, "alert_desc", { crop: cropName, mandi: mandiName })}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <label
          htmlFor="alert-target-input"
          className="block text-xs font-bold uppercase tracking-wider text-soil-muted"
        >
          {t(lang, "alert_target_label")}
        </label>
        <div className="mt-2 flex items-center gap-2.5">
          <motion.button
            type="button"
            onClick={() => adjustTarget(-50)}
            whileTap={prefersReduced ? undefined : { scale: 0.94 }}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-soil-border bg-oat text-forest transition-colors hover:bg-turmeric-soft"
            aria-label={t(lang, "alert_decrease_btn")}
          >
            <Minus className="h-5 w-5" />
          </motion.button>
          <input
            id="alert-target-input"
            type="number"
            min={100}
            step={50}
            value={targetPrice}
            onChange={(e) => setTargetPrice(Number(e.target.value) || 0)}
            className="font-display h-12 w-full rounded-2xl border border-soil-border bg-cream px-3 text-center text-xl font-extrabold text-forest focus:border-leaf focus:outline-none"
          />
          <motion.button
            type="button"
            onClick={() => adjustTarget(50)}
            whileTap={prefersReduced ? undefined : { scale: 0.94 }}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-soil-border bg-oat text-forest transition-colors hover:bg-turmeric-soft"
            aria-label={t(lang, "alert_increase_btn")}
          >
            <Plus className="h-5 w-5" />
          </motion.button>
        </div>
      </div>

      <motion.button
        type="button"
        onClick={handleToggle}
        whileTap={prefersReduced ? undefined : { scale: 0.97 }}
        className={`mt-4 flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-[22px] px-4 py-3 text-sm font-bold shadow-soil-sm transition-colors ${
          isEnabled
            ? "bg-forest text-cream hover:bg-forest-deep"
            : "border border-soil-border bg-oat text-forest hover:bg-turmeric-soft"
        }`}
      >
        <motion.span
          key={`btn-bell-${ringKey}`}
          animate={
            !prefersReduced && ringKey > 0
              ? { rotate: [0, -20, 18, -14, 10, 0] }
              : undefined
          }
          transition={{ duration: 0.55 }}
          className="inline-flex shrink-0"
        >
          {isEnabled ? (
            <BellRing className="h-5 w-5 text-turmeric" aria-hidden="true" />
          ) : (
            <Bell className="h-5 w-5" aria-hidden="true" />
          )}
        </motion.span>
        <span>
          {isEnabled
            ? `${t(lang, "alert_active", { target: targetPrice })} • ${t(lang, "alert_disable")}`
            : t(lang, "alert_enable")}
        </span>
      </motion.button>
    </section>
  );
}
