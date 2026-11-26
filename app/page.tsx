"use client";

import {
  AlertCircle,
  ArrowLeft,
  BellRing,
  CheckCircle2,
  Database,
  Globe,
  RefreshCw,
  Sprout,
  WifiOff,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AdviceCard from "./components/AdviceCard";
import BacktestPanel from "./components/BacktestPanel";
import NearbyMandisList from "./components/NearbyMandisList";
import PriceAlertCard from "./components/PriceAlertCard";
import PriceChart from "./components/PriceChart";
import { localizedName, t, type LangCode } from "./i18n";
import type {
  MarketIndex,
  PriceAlertRule,
  SeriesData,
  SummaryIndex,
} from "./types/market";

type ScreenStep = "language" | "selector" | "result";

const STORAGE_KEYS = {
  lang: "rootcause_lang_v1",
  selection: "rootcause_selection_v1",
  alerts: "rootcause_alerts_v1",
  indexCache: "rootcause_cache_index_v1",
  summaryCache: "rootcause_cache_summary_v1",
  seriesPrefix: "rootcause_cache_series_v1_",
};

const LANG_OPTIONS: Array<{ code: LangCode; native: string; english: string; speech: string }> = [
  { code: "kn", native: "ಕನ್ನಡ", english: "Kannada", speech: "kn-IN" },
  { code: "hi", native: "हिन्दी", english: "Hindi", speech: "hi-IN" },
  { code: "en", native: "English", english: "English", speech: "en-IN" },
];

export default function HomePage() {
  const [step, setStep] = useState<ScreenStep>("language");
  const [lang, setLang] = useState<LangCode>("kn");
  const [indexData, setIndexData] = useState<MarketIndex | null>(null);
  const [summaryData, setSummaryData] = useState<SummaryIndex | null>(null);
  const [selectedCrop, setSelectedCrop] = useState<string>("ragi");
  const [selectedState, setSelectedState] = useState<string>("karnataka");
  const [selectedMandi, setSelectedMandi] = useState<string>("tumkur");
  const [seriesData, setSeriesData] = useState<SeriesData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [alerts, setAlerts] = useState<Record<string, PriceAlertRule>>({});
  const [triggeredBanners, setTriggeredBanners] = useState<
    Array<{ id: string; crop_id: string; mandi_id: string; current_price: number; target_price: number }>
  >([]);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
  }, []);

  // Load saved preferences, alerts, and register service worker
  useEffect(() => {
    try {
      const savedLang = localStorage.getItem(STORAGE_KEYS.lang) as LangCode | null;
      if (savedLang && (savedLang === "kn" || savedLang === "hi" || savedLang === "en")) {
        setLang(savedLang);
      }
      const savedSel = localStorage.getItem(STORAGE_KEYS.selection);
      if (savedSel) {
        const parsed = JSON.parse(savedSel);
        if (parsed.crop) setSelectedCrop(parsed.crop);
        if (parsed.state) setSelectedState(parsed.state);
        if (parsed.mandi) setSelectedMandi(parsed.mandi);
      }
      const savedAlerts = localStorage.getItem(STORAGE_KEYS.alerts);
      if (savedAlerts) {
        setAlerts(JSON.parse(savedAlerts));
      }
    } catch {
      // Ignore storage read errors in restricted browsers
    }

    if (typeof navigator !== "undefined") {
      setIsOffline(!navigator.onLine);
      const onOnline = () => setIsOffline(false);
      const onOffline = () => setIsOffline(true);
      window.addEventListener("online", onOnline);
      window.addEventListener("offline", onOffline);

      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("/sw.js").catch(() => {
          // SW registration is progressive; ignore if unavailable
        });
      }

      return () => {
        window.removeEventListener("online", onOnline);
        window.removeEventListener("offline", onOffline);
      };
    }
  }, []);

  const fetchIndexAndSummary = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [idxRes, sumRes] = await Promise.all([
        fetch("/data/index.json", { cache: "no-cache" }),
        fetch("/data/summary.json", { cache: "no-cache" }),
      ]);
      if (!idxRes.ok || !sumRes.ok) throw new Error("Failed to fetch index");
      const idx: MarketIndex = await idxRes.json();
      const sum: SummaryIndex = await sumRes.json();
      setIndexData(idx);
      setSummaryData(sum);
      try {
        localStorage.setItem(STORAGE_KEYS.indexCache, JSON.stringify(idx));
        localStorage.setItem(STORAGE_KEYS.summaryCache, JSON.stringify(sum));
      } catch {
        // Ignore quota errors
      }
    } catch {
      // Fall back to cached JSON in localStorage
      try {
        const cachedIdx = localStorage.getItem(STORAGE_KEYS.indexCache);
        const cachedSum = localStorage.getItem(STORAGE_KEYS.summaryCache);
        if (cachedIdx) {
          setIndexData(JSON.parse(cachedIdx));
          if (cachedSum) setSummaryData(JSON.parse(cachedSum));
          setIsOffline(true);
        } else {
          setLoadError(true);
        }
      } catch {
        setLoadError(true);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIndexAndSummary();
  }, [fetchIndexAndSummary]);

  // Evaluate price alerts against latest summary on load
  useEffect(() => {
    if (!summaryData) return;
    const triggered: Array<{
      id: string;
      crop_id: string;
      mandi_id: string;
      current_price: number;
      target_price: number;
    }> = [];
    for (const rule of Object.values(alerts)) {
      if (!rule.enabled) continue;
      const entry = summaryData.prices[`${rule.crop_id}_${rule.mandi_id}`];
      if (entry && entry.current_price >= rule.target_price) {
        triggered.push({
          id: rule.id,
          crop_id: rule.crop_id,
          mandi_id: rule.mandi_id,
          current_price: entry.current_price,
          target_price: rule.target_price,
        });
      }
    }
    setTriggeredBanners(triggered);
  }, [alerts, summaryData]);

  const loadSeries = useCallback(async (cropId: string, mandiId: string) => {
    setLoading(true);
    setLoadError(false);
    const key = `${cropId}_${mandiId}`;
    try {
      const res = await fetch(`/data/series/${key}.json`, { cache: "no-cache" });
      if (!res.ok) throw new Error("Series fetch failed");
      const data: SeriesData = await res.json();
      setSeriesData(data);
      try {
        localStorage.setItem(`${STORAGE_KEYS.seriesPrefix}${key}`, JSON.stringify(data));
      } catch {
        // Ignore quota errors
      }
    } catch {
      try {
        const cached = localStorage.getItem(`${STORAGE_KEYS.seriesPrefix}${key}`);
        if (cached) {
          setSeriesData(JSON.parse(cached));
          setIsOffline(true);
        } else {
          setLoadError(true);
        }
      } catch {
        setLoadError(true);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLanguageChange = (nextLang: LangCode) => {
    stopAudio();
    setLang(nextLang);
    try {
      localStorage.setItem(STORAGE_KEYS.lang, nextLang);
    } catch {
      // Ignore
    }
  };

  const handleSelectLanguageScreen = (nextLang: LangCode) => {
    handleLanguageChange(nextLang);
    setStep("selector");
  };

  const handleShowResult = async () => {
    stopAudio();
    try {
      localStorage.setItem(
        STORAGE_KEYS.selection,
        JSON.stringify({ crop: selectedCrop, state: selectedState, mandi: selectedMandi })
      );
    } catch {
      // Ignore
    }
    setStep("result");
    await loadSeries(selectedCrop, selectedMandi);
  };

  const handleSaveAlert = (rule: PriceAlertRule | null) => {
    const key = `${selectedCrop}_${selectedMandi}`;
    const next = { ...alerts };
    if (rule) {
      next[key] = rule;
    } else {
      delete next[key];
    }
    setAlerts(next);
    try {
      localStorage.setItem(STORAGE_KEYS.alerts, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const buildSpokenScript = useCallback(
    (data: SeriesData, activeLang: LangCode) => {
      const actionLabel =
        data.advice.action === "WAIT"
          ? t(activeLang, "action_wait")
          : t(activeLang, "action_sell_now");
      const reason = t(activeLang, `reason_${data.advice.reason_code}`, {
        days: data.advice.horizon_days,
        pct: Math.abs(data.advice.expected_change_pct).toFixed(1),
        peak: Math.round(data.advice.peak_price),
      });
      const better =
        data.advice.better_nearby_mandi && Math.round(data.advice.better_nearby_mandi.net_gain) > 0
          ? " " +
            t(activeLang, "better_mandi_tip", {
              mandi: localizedName(data.advice.better_nearby_mandi.name, activeLang),
              km: data.advice.better_nearby_mandi.distance_km,
              price: Math.round(data.advice.better_nearby_mandi.current_price),
              gain: Math.round(data.advice.better_nearby_mandi.net_gain),
            })
          : "";
      return `${actionLabel}. ${reason}${better}`;
    },
    []
  );

  const speakWithWebSpeech = useCallback(
    (text: string, activeLang: LangCode) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setIsPlaying(false);
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const option = LANG_OPTIONS.find((l) => l.code === activeLang);
      utterance.lang = option?.speech ?? "en-IN";
      utterance.rate = 0.95;
      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);
      setIsPlaying(true);
      window.speechSynthesis.speak(utterance);
    },
    []
  );

  const handleToggleAudio = useCallback(() => {
    if (isPlaying) {
      stopAudio();
      return;
    }
    if (!seriesData) return;

    const audioUrl = `/audio/${lang}/${seriesData.crop.id}_${seriesData.mandi.id}.mp3`;
    const fallbackText = buildSpokenScript(seriesData, lang);

    try {
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      setIsPlaying(true);
      audio.onended = () => {
        audioRef.current = null;
        setIsPlaying(false);
      };
      audio.onerror = () => {
        audioRef.current = null;
        speakWithWebSpeech(fallbackText, lang);
      };
      audio.play().catch(() => {
        audioRef.current = null;
        speakWithWebSpeech(fallbackText, lang);
      });
    } catch {
      speakWithWebSpeech(fallbackText, lang);
    }
  }, [buildSpokenScript, isPlaying, lang, seriesData, speakWithWebSpeech, stopAudio]);

  const activeStateObj = useMemo(
    () => indexData?.states.find((s) => s.id === selectedState) ?? indexData?.states[0],
    [indexData, selectedState]
  );

  const findCropName = (cropId: string) => {
    const c = indexData?.crops.find((item) => item.id === cropId);
    return c ? localizedName(c.name, lang, cropId) : cropId;
  };

  const findMandiName = (mandiId: string) => {
    for (const s of indexData?.states ?? []) {
      const m = s.mandis.find((item) => item.id === mandiId);
      if (m) return localizedName(m.name, lang, mandiId);
    }
    return mandiId;
  };

  const formatTimestamp = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(
        lang === "kn" ? "kn-IN" : lang === "hi" ? "hi-IN" : "en-IN",
        { dateStyle: "medium", timeStyle: "short" }
      );
    } catch {
      return iso;
    }
  };

  return (
    <div className="min-h-screen bg-[#e9efe4] sm:px-4 sm:py-6">
      <div className="mx-auto flex min-h-screen w-full max-w-[480px] flex-col bg-[#f8faf7] sm:min-h-[calc(100vh-3rem)] sm:rounded-3xl sm:border sm:border-slate-300/90 sm:shadow-xl">
        {/* Persistent Top Header with Instant Language Switcher */}
        <header className="sticky top-0 z-20 border-b-2 border-slate-300 bg-white/95 px-4 py-3 backdrop-blur sm:rounded-t-3xl">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              {step !== "language" ? (
                <button
                  type="button"
                  onClick={() => {
                    stopAudio();
                    setStep(step === "result" ? "selector" : "language");
                  }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-slate-300 bg-slate-100 text-slate-900 active:bg-slate-200"
                  aria-label={t(lang, "change_selection")}
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-800 text-white">
                  <Sprout className="h-6 w-6" aria-hidden="true" />
                </div>
              )}
              <div className="min-w-0">
                <h1 className="text-base font-extrabold leading-snug text-slate-950">
                  {t(lang, "app_name")}
                </h1>
                <p className="text-[11px] font-semibold leading-snug text-slate-600">
                  {t(lang, "app_tagline")}
                </p>
              </div>
            </div>

            {/* Language Switcher — always accessible without losing selection */}
            <div
              className="flex shrink-0 items-center rounded-xl border-2 border-slate-300 bg-slate-100 p-0.5"
              role="group"
              aria-label={t(lang, "change_language")}
            >
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => handleLanguageChange(opt.code)}
                  className={`min-h-[38px] rounded-lg px-2 py-1 text-xs font-extrabold transition-colors ${
                    lang === opt.code
                      ? "bg-emerald-800 text-white shadow-sm"
                      : "text-slate-800 hover:bg-slate-200"
                  }`}
                >
                  {opt.code === "kn" ? "ಕನ್ನಡ" : opt.code === "hi" ? "हिन्दी" : "EN"}
                </button>
              ))}
            </div>
          </div>
        </header>

        <main className="flex-1 space-y-4 px-4 py-5">
          {/* Offline / Online indicator */}
          {isOffline ? (
            <div className="flex items-center gap-2 rounded-xl border-2 border-amber-700 bg-amber-100 px-3.5 py-2.5 text-xs font-bold leading-snug text-amber-950">
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t(lang, "offline_badge")}</span>
            </div>
          ) : null}

          {/* In-App Triggered Price Alert Banners */}
          {triggeredBanners.map((b) => (
            <div
              key={b.id}
              className="flex items-start justify-between gap-2 rounded-xl border-2 border-emerald-800 bg-emerald-100 px-3.5 py-3 text-xs font-bold leading-relaxed text-emerald-950"
            >
              <div className="flex items-start gap-2">
                <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" aria-hidden="true" />
                <span>
                  {t(lang, "alert_triggered_banner", {
                    crop: findCropName(b.crop_id),
                    mandi: findMandiName(b.mandi_id),
                    price: Math.round(b.current_price),
                    target: Math.round(b.target_price),
                  })}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setTriggeredBanners((prev) => prev.filter((x) => x.id !== b.id))}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/80 text-slate-900"
                aria-label={t(lang, "dismiss")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}

          {/* Screen 1: Language Picker */}
          {step === "language" && (
            <section className="space-y-4">
              <div className="rounded-2xl border-2 border-slate-300 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2.5 text-emerald-900">
                  <Globe className="h-6 w-6 shrink-0" aria-hidden="true" />
                  <h2 className="text-xl font-extrabold leading-snug text-slate-950">
                    {t(lang, "pick_language_title")}
                  </h2>
                </div>
                <p className="mt-1 text-sm font-medium leading-relaxed text-slate-700">
                  {t(lang, "pick_language_subtitle")}
                </p>

                <div className="mt-5 space-y-3">
                  {LANG_OPTIONS.map((opt) => {
                    const selected = lang === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => handleSelectLanguageScreen(opt.code)}
                        className={`flex min-h-[64px] w-full items-center justify-between rounded-2xl border-2 px-5 py-4 text-left transition-all active:scale-[0.99] ${
                          selected
                            ? "border-emerald-800 bg-emerald-50 shadow-sm"
                            : "border-slate-300 bg-slate-50 hover:border-slate-500"
                        }`}
                      >
                        <div>
                          <div className="text-xl font-extrabold leading-snug text-slate-950">
                            {opt.native}
                          </div>
                          <div className="text-xs font-semibold text-slate-600">
                            {opt.english}
                          </div>
                        </div>
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-full border-2 ${
                            selected
                              ? "border-emerald-800 bg-emerald-800 text-white"
                              : "border-slate-400 bg-white"
                          }`}
                        >
                          {selected ? <CheckCircle2 className="h-5 w-5" /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setStep("selector")}
                  className="mt-5 flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-emerald-800 px-5 py-3.5 text-base font-extrabold leading-snug text-white shadow-sm active:bg-emerald-900"
                >
                  {t(lang, "continue_btn")}
                </button>
              </div>
            </section>
          )}

          {/* Screen 2: Crop + State + Mandi Selector */}
          {step === "selector" && (
            <section className="space-y-4">
              <div className="rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-sm">
                <h2 className="text-xl font-extrabold leading-snug text-slate-950">
                  {t(lang, "selector_title")}
                </h2>
                <p className="mt-0.5 text-sm font-medium leading-relaxed text-slate-700">
                  {t(lang, "selector_subtitle")}
                </p>

                {loading && !indexData ? (
                  <div className="py-10 text-center text-sm font-bold text-slate-700">
                    {t(lang, "loading_data")}
                  </div>
                ) : loadError && !indexData ? (
                  <div className="mt-4 rounded-xl border-2 border-rose-700 bg-rose-50 p-4 text-center">
                    <AlertCircle className="mx-auto h-6 w-6 text-rose-800" />
                    <p className="mt-2 text-sm font-bold leading-relaxed text-rose-950">
                      {t(lang, "error_loading")}
                    </p>
                    <button
                      type="button"
                      onClick={fetchIndexAndSummary}
                      className="mt-3 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white"
                    >
                      <RefreshCw className="h-4 w-4" />
                      {t(lang, "retry")}
                    </button>
                  </div>
                ) : indexData ? (
                  <div className="mt-4 space-y-5">
                    {/* 1. Crop Picker */}
                    <div>
                      <h3 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-slate-800">
                        {t(lang, "step_crop")}
                      </h3>
                      <div className="grid grid-cols-2 gap-2.5">
                        {indexData.crops.map((crop) => {
                          const active = selectedCrop === crop.id;
                          return (
                            <button
                              key={crop.id}
                              type="button"
                              onClick={() => setSelectedCrop(crop.id)}
                              className={`flex min-h-[64px] flex-col items-start justify-center rounded-xl border-2 px-3.5 py-2.5 text-left transition-all ${
                                active
                                  ? "border-emerald-800 bg-emerald-50 shadow-sm"
                                  : "border-slate-300 bg-slate-50"
                              }`}
                            >
                              <span className="text-base font-extrabold leading-snug text-slate-950">
                                {localizedName(crop.name, lang)}
                              </span>
                              <span className="mt-0.5 text-[11px] font-semibold leading-snug text-slate-700">
                                {t(lang, `perishability_${crop.perishability}`)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. State Picker */}
                    <div>
                      <label
                        htmlFor="state-select"
                        className="mb-2 block text-sm font-extrabold uppercase tracking-wide text-slate-800"
                      >
                        {t(lang, "step_state")}
                      </label>
                      <select
                        id="state-select"
                        value={selectedState}
                        onChange={(e) => {
                          const nextState = e.target.value;
                          setSelectedState(nextState);
                          const st = indexData.states.find((s) => s.id === nextState);
                          if (st && st.mandis.length > 0) {
                            setSelectedMandi(st.mandis[0].id);
                          }
                        }}
                        className="min-h-[52px] w-full rounded-xl border-2 border-slate-400 bg-white px-3.5 text-base font-bold text-slate-950"
                      >
                        {indexData.states.map((st) => (
                          <option key={st.id} value={st.id}>
                            {localizedName(st.name, lang)}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 3. Mandi Picker */}
                    <div>
                      <h3 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-slate-800">
                        {t(lang, "step_mandi")}
                      </h3>
                      <div className="grid grid-cols-2 gap-2.5">
                        {(activeStateObj?.mandis ?? []).map((mandi) => {
                          const active = selectedMandi === mandi.id;
                          return (
                            <button
                              key={mandi.id}
                              type="button"
                              onClick={() => setSelectedMandi(mandi.id)}
                              className={`flex min-h-[56px] flex-col items-start justify-center rounded-xl border-2 px-3.5 py-2 text-left transition-all ${
                                active
                                  ? "border-emerald-800 bg-emerald-50 shadow-sm"
                                  : "border-slate-300 bg-slate-50"
                              }`}
                            >
                              <span className="text-base font-extrabold leading-snug text-slate-950">
                                {localizedName(mandi.name, lang)}
                              </span>
                              <span className="mt-0.5 text-[11px] font-semibold leading-snug text-slate-600">
                                {mandi.district}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleShowResult}
                      className="flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-emerald-800 px-5 py-3.5 text-base font-extrabold leading-snug text-white shadow-md active:bg-emerald-900"
                    >
                      {t(lang, "show_advice_btn")}
                    </button>
                  </div>
                ) : null}
              </div>
            </section>
          )}

          {/* Screen 3: Result Screen */}
          {step === "result" && (
            <div className="space-y-4">
              {loading && !seriesData ? (
                <div className="rounded-2xl border-2 border-slate-300 bg-white p-8 text-center text-base font-bold text-slate-800">
                  {t(lang, "loading_data")}
                </div>
              ) : loadError && !seriesData ? (
                <div className="rounded-2xl border-2 border-rose-700 bg-rose-50 p-6 text-center">
                  <AlertCircle className="mx-auto h-7 w-7 text-rose-800" />
                  <p className="mt-2 text-sm font-bold leading-relaxed text-rose-950">
                    {t(lang, "error_loading")}
                  </p>
                  <button
                    type="button"
                    onClick={() => loadSeries(selectedCrop, selectedMandi)}
                    className="mt-3 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white"
                  >
                    <RefreshCw className="h-4 w-4" />
                    {t(lang, "retry")}
                  </button>
                </div>
              ) : seriesData ? (
                <>
                  <AdviceCard
                    advice={seriesData.advice}
                    cropName={localizedName(seriesData.crop.name, lang)}
                    mandiName={localizedName(seriesData.mandi.name, lang)}
                    currentPrice={seriesData.current_price}
                    change7dPct={seriesData.change_7d_pct}
                    nearbyMandis={seriesData.nearby_mandis}
                    lang={lang}
                    isPlaying={isPlaying}
                    onToggleAudio={handleToggleAudio}
                  />

                  <PriceChart
                    history={seriesData.history}
                    forecast={seriesData.forecast}
                    lang={lang}
                  />

                  <NearbyMandisList mandis={seriesData.nearby_mandis} lang={lang} />

                  <BacktestPanel backtest={seriesData.backtest} lang={lang} />

                  <PriceAlertCard
                    cropId={seriesData.crop.id}
                    cropName={localizedName(seriesData.crop.name, lang)}
                    mandiId={seriesData.mandi.id}
                    mandiName={localizedName(seriesData.mandi.name, lang)}
                    stateId={seriesData.state.id}
                    currentPrice={seriesData.current_price}
                    lang={lang}
                    existingAlert={alerts[`${seriesData.crop.id}_${seriesData.mandi.id}`] ?? null}
                    onSaveAlert={handleSaveAlert}
                  />

                  {/* Required Data Source & Last Updated Metadata */}
                  <footer className="rounded-2xl border-2 border-slate-300 bg-slate-100 p-3.5 text-xs font-semibold leading-relaxed text-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Database className="h-4 w-4 shrink-0 text-slate-700" aria-hidden="true" />
                        <span>
                          {t(lang, "source_label")}:{" "}
                          {t(lang, `source_${seriesData.data_source}`)}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                          seriesData.data_source === "agmarknet_live"
                            ? "border-emerald-700 bg-emerald-100 text-emerald-900"
                            : "border-amber-700 bg-amber-100 text-amber-950"
                        }`}
                      >
                        {seriesData.data_source === "agmarknet_live"
                          ? t(lang, "source_live_badge")
                          : t(lang, "source_demo_badge")}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-slate-700">
                      <span>
                        {t(lang, "price_date")}: {seriesData.latest_price_date}
                      </span>
                      <span>
                        {t(lang, "last_updated")}: {formatTimestamp(seriesData.last_updated)}
                      </span>
                    </div>
                  </footer>
                </>
              ) : null}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
