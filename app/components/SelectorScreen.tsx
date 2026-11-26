"use client";

import { AnimatePresence, m as motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronRight,
  MapPin,
  RefreshCw,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { localizedDistrict, localizedName, t, type LangCode } from "../i18n";
import type { MarketIndex, StateInfo } from "../types/market";
import { CropIcon } from "./CropIcons";

interface SelectorScreenProps {
  lang: LangCode;
  indexData: MarketIndex | null;
  loading: boolean;
  loadError: boolean;
  selectedCrop: string;
  selectedState: string;
  selectedMandi: string;
  activeStateObj: StateInfo | undefined;
  onSelectCrop: (cropId: string) => void;
  onSelectState: (stateId: string, firstMandiId?: string) => void;
  onSelectMandi: (mandiId: string) => void;
  onRetry: () => void;
  onShowResult: () => void;
}

export default function SelectorScreen({
  lang,
  indexData,
  loading,
  loadError,
  selectedCrop,
  selectedState,
  selectedMandi,
  activeStateObj,
  onSelectCrop,
  onSelectState,
  onSelectMandi,
  onRetry,
  onShowResult,
}: SelectorScreenProps) {
  const prefersReduced = useReducedMotion();
  const [sheetOpen, setSheetOpen] = useState(false);

  const selectedMandiObj = (activeStateObj?.mandis ?? []).find(
    (m) => m.id === selectedMandi
  );

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheetOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheetOpen]);

  return (
    <section className="space-y-4 pt-1">
      <div
        className="flex items-center gap-2 rounded-[22px] border border-soil-border bg-cream-card px-3.5 py-2.5 shadow-soil-sm"
        aria-label={t(lang, "steps_aria_label")}
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3 py-1 text-xs font-bold text-cream">
          <Check className="h-3.5 w-3.5 text-turmeric" strokeWidth={2.5} aria-hidden="true" />
          {t(lang, "step_indicator_crop")}
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-soil-muted" aria-hidden="true" />
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
            sheetOpen
              ? "bg-leaf-soft text-forest ring-1 ring-leaf"
              : "bg-oat text-soil hover:bg-turmeric-soft"
          }`}
        >
          <MapPin className="h-3.5 w-3.5 shrink-0 text-leaf-dark" aria-hidden="true" />
          {t(lang, "step_indicator_mandi")}
        </button>
      </div>

      <div className="rounded-[28px] border border-soil-border bg-cream-card p-5 shadow-soil-md">
        <h1 className="font-display text-2xl font-bold leading-snug text-forest">
          {t(lang, "selector_title")}
        </h1>
        <p className="mt-0.5 text-base text-soil-muted">
          {t(lang, "selector_subtitle")}
        </p>

        {loading && !indexData ? (
          <div className="mt-5 grid grid-cols-2 gap-3" aria-busy="true">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="animate-shimmer h-28 rounded-[22px] bg-oat" />
            ))}
            <span className="sr-only">{t(lang, "loading_data")}</span>
          </div>
        ) : loadError && !indexData ? (
          <div className="mt-4 rounded-[22px] border border-terracotta/40 bg-terracotta-soft p-5 text-center">
            <AlertCircle className="mx-auto h-7 w-7 text-terracotta" />
            <p className="mt-2 text-base font-bold text-terracotta">
              {t(lang, "error_loading")}
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-forest px-5 py-2.5 text-sm font-bold text-cream"
            >
              <RefreshCw className="h-4 w-4" />
              {t(lang, "retry")}
            </button>
          </div>
        ) : indexData ? (
          <div className="mt-5 space-y-5">
            <div>
              <h2 className="mb-2.5 text-sm font-bold uppercase tracking-wider text-soil-muted">
                {t(lang, "step_crop")}
              </h2>

              <div className="grid grid-cols-2 gap-3">
                {indexData.crops.map((crop, idx) => {
                  const active = selectedCrop === crop.id;
                  const isLastOdd =
                    indexData.crops.length % 2 === 1 && idx === indexData.crops.length - 1;

                  return (
                    <motion.button
                      key={crop.id}
                      type="button"
                      onClick={() => onSelectCrop(crop.id)}
                      whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                      animate={prefersReduced ? undefined : { scale: active ? 1.015 : 1 }}
                      transition={{ type: "spring", stiffness: 420, damping: 24 }}
                      className={`relative flex min-h-[96px] rounded-[24px] border-2 p-3.5 text-left transition-colors ${
                        isLastOdd ? "col-span-2 flex-row items-center gap-3.5" : "flex-col justify-between gap-2"
                      } ${
                        active
                          ? "border-leaf bg-leaf-soft/75 ring-2 ring-leaf/30 shadow-soil-sm"
                          : "border-soil-border bg-cream hover:border-leaf/60"
                      }`}
                      aria-pressed={active}
                    >
                      <div className={`flex items-center justify-between ${isLastOdd ? "shrink-0" : "w-full"}`}>
                        <CropIcon cropId={crop.id} active={active} className="h-10 w-10 shrink-0" />
                        {!isLastOdd && active ? (
                          <motion.span
                            initial={prefersReduced ? false : { scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: "spring", stiffness: 500, damping: 22 }}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-cream"
                          >
                            <Check className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                          </motion.span>
                        ) : null}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="break-words text-base font-extrabold leading-snug text-forest">
                          {localizedName(crop.name, lang)}
                        </div>
                        <div className="mt-1 inline-block max-w-full rounded-full bg-cream-card/90 px-2 py-0.5 text-xs font-semibold text-soil-muted">
                          {t(lang, `perishability_${crop.perishability}`)}
                        </div>
                      </div>

                      {isLastOdd && active ? (
                        <motion.span
                          initial={prefersReduced ? false : { scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: "spring", stiffness: 500, damping: 22 }}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest text-cream"
                        >
                          <Check className="h-4 w-4" strokeWidth={2.8} aria-hidden="true" />
                        </motion.span>
                      ) : null}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-soil-muted">
                {t(lang, "step_mandi")}
              </h2>
              <motion.button
                type="button"
                onClick={() => setSheetOpen(true)}
                whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-[24px] border-2 border-soil-border bg-oat/70 px-4 py-3 text-left transition-colors hover:border-leaf"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream-card text-forest shadow-soil-sm">
                    <MapPin className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-soil-muted">
                      {t(lang, "selected_mandi_label")} •{" "}
                      {activeStateObj ? localizedName(activeStateObj.name, lang) : ""}
                    </div>
                    <div className="truncate text-lg font-extrabold text-forest">
                      {selectedMandiObj
                        ? localizedName(selectedMandiObj.name, lang)
                        : t(lang, "choose_mandi_btn")}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 rounded-xl bg-cream-card px-3 py-1.5 text-xs font-bold text-forest shadow-soil-sm">
                  {t(lang, "change_mandi_btn")}
                </span>
              </motion.button>
            </div>

            <motion.button
              type="button"
              onClick={onShowResult}
              whileTap={prefersReduced ? undefined : { scale: 0.97 }}
              className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-[24px] bg-forest px-5 py-3.5 text-base font-bold text-cream shadow-soil-lg transition-colors hover:bg-forest-deep"
            >
              <span>{t(lang, "show_advice_btn")}</span>
              <ArrowRight className="h-5 w-5 shrink-0 text-turmeric" strokeWidth={2.2} aria-hidden="true" />
            </motion.button>
          </div>
        ) : null}
      </div>

      <AnimatePresence>
        {sheetOpen && indexData ? (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mandi-sheet-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReduced ? 0 : 0.22 }}
              onClick={() => setSheetOpen(false)}
              className="fixed inset-0 bg-forest-deep/45 backdrop-blur-[2px]"
            />

            <motion.div
              initial={prefersReduced ? false : { y: "100%" }}
              animate={{ y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { y: "100%" }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { type: "spring", damping: 32, stiffness: 340 }
              }
              className="relative z-10 max-h-[86svh] w-full max-w-lg overflow-y-auto rounded-t-[32px] border-t border-soil-border bg-cream-card px-5 pt-3 pb-6 shadow-soil-lg"
            >
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-soil-border" aria-hidden="true" />

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 id="mandi-sheet-title" className="font-display text-xl font-bold text-forest">
                    {t(lang, "mandi_sheet_title")}
                  </h2>
                  <p className="mt-0.5 text-sm text-soil-muted">
                    {t(lang, "mandi_sheet_subtitle")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-soil-border bg-cream text-soil hover:bg-oat"
                  aria-label={t(lang, "dismiss")}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="sheet-state-select"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-soil-muted"
                >
                  {t(lang, "step_state")}
                </label>
                <select
                  id="sheet-state-select"
                  value={selectedState}
                  onChange={(e) => {
                    const nextState = e.target.value;
                    const st = indexData.states.find((s) => s.id === nextState);
                    onSelectState(nextState, st?.mandis[0]?.id);
                  }}
                  className="min-h-[50px] w-full rounded-2xl border border-soil-border bg-cream px-4 py-2.5 text-base font-bold text-forest"
                >
                  {indexData.states.map((st) => (
                    <option key={st.id} value={st.id}>
                      {localizedName(st.name, lang)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {(activeStateObj?.mandis ?? []).map((mandi, idx, arr) => {
                  const active = selectedMandi === mandi.id;
                  const isLastOdd = arr.length % 2 === 1 && idx === arr.length - 1;
                  return (
                    <motion.button
                      key={mandi.id}
                      type="button"
                      onClick={() => onSelectMandi(mandi.id)}
                      whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                      className={`flex min-h-[64px] items-center justify-between gap-2 rounded-[20px] border-2 px-3.5 py-2.5 text-left transition-colors ${
                        isLastOdd ? "col-span-2" : ""
                      } ${
                        active
                          ? "border-leaf bg-leaf-soft/75 ring-2 ring-leaf/30"
                          : "border-soil-border bg-cream hover:border-leaf/60"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-base font-extrabold text-forest">
                          {localizedName(mandi.name, lang)}
                        </div>
                        <div className="truncate text-xs font-semibold text-soil-muted">
                          {localizedDistrict(mandi.district, lang)}
                        </div>
                      </div>
                      {active ? (
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-cream">
                          <Check className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                        </span>
                      ) : null}
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  className="flex min-h-[52px] flex-1 items-center justify-center rounded-[20px] border border-soil-border bg-oat px-4 text-sm font-bold text-forest"
                >
                  {t(lang, "confirm_mandi_btn")}
                </button>
                <motion.button
                  type="button"
                  onClick={() => {
                    setSheetOpen(false);
                    onShowResult();
                  }}
                  whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                  className="flex min-h-[52px] flex-[1.4] items-center justify-center gap-2 rounded-[20px] bg-forest px-4 text-sm font-bold text-cream shadow-soil-md"
                >
                  <span>{t(lang, "show_advice_btn")}</span>
                  <ArrowRight className="h-4 w-4 text-turmeric" aria-hidden="true" />
                </motion.button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
