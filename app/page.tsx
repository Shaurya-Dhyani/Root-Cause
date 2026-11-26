"use client";

import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  m as motion,
  useReducedMotion,
} from "framer-motion";
import { AlertCircle, BellRing, Database, RefreshCw, WifiOff, X } from "lucide-react";

const loadMotionFeatures = () =>
  import("./components/motionFeatures").then((mod) => mod.default);
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import LandingScreen from "./components/LandingScreen";
import { RevealCard } from "./components/MotionPrimitives";
import TopBar, { type AppStep, type LangOptionItem } from "./components/TopBar";
import {
  formatFullDateLocalized,
  localeForLang,
  localizedName,
  t,
  type LangCode,
} from "./i18n";
import type {
  MarketIndex,
  PriceAlertRule,
  SeriesData,
  SummaryIndex,
} from "./types/market";

const LanguageScreen = dynamic(() => import("./components/LanguageScreen"));
const SelectorScreen = dynamic(() => import("./components/SelectorScreen"));
const AdviceCard = dynamic(() => import("./components/AdviceCard"));
const NearbyMandisList = dynamic(() => import("./components/NearbyMandisList"));
const BacktestPanel = dynamic(() => import("./components/BacktestPanel"));
const PriceAlertCard = dynamic(() => import("./components/PriceAlertCard"));
const PriceChart = dynamic(() => import("./components/PriceChart"), {
  ssr: false,
  loading: () => (
    <div className="rounded-[28px] border border-soil-border bg-cream-card p-5 shadow-soil-md">
      <div className="animate-shimmer h-6 w-48 rounded-xl bg-oat" />
      <div className="animate-shimmer mt-2 h-4 w-64 rounded-lg bg-oat" />
      <div className="animate-shimmer mt-4 h-64 w-full rounded-2xl bg-oat" />
    </div>
  ),
});

const STORAGE_KEYS = {
  lang: "rootcause_lang_v1",
  selection: "rootcause_selection_v1",
  alerts: "rootcause_alerts_v1",
  indexCache: "rootcause_cache_index_v1",
  summaryCache: "rootcause_cache_summary_v1",
  seriesPrefix: "rootcause_cache_series_v1_",
};

const LANG_OPTIONS: LangOptionItem[] = [
  { code: "kn", native: "ಕನ್ನಡ", short: "ಕನ್ನಡ", english: "Kannada", speech: "kn-IN" },
  { code: "hi", native: "हिन्दी", short: "हिन्दी", english: "Hindi", speech: "hi-IN" },
  { code: "en", native: "English", short: "EN", english: "English", speech: "en-IN" },
];

export default function HomePage() {
  const prefersReduced = useReducedMotion();
  const [step, setStep] = useState<AppStep>("landing");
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
    Array<{
      id: string;
      crop_id: string;
      mandi_id: string;
      current_price: number;
      target_price: number;
    }>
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

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
      document.documentElement.dataset.lang = lang;
    }
  }, [lang]);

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

  const navigateStep = (nextStep: AppStep) => {
    setStep(nextStep);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
    }
  };

  const handleLanguageChange = (nextLang: LangCode) => {
    stopAudio();
    setLang(nextLang);
    try {
      localStorage.setItem(STORAGE_KEYS.lang, nextLang);
    } catch {
      // Ignore
    }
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
    navigateStep("result");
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
      const better = data.advice.better_nearby_mandi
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
      return new Date(iso).toLocaleString(localeForLang(lang), {
        dateStyle: "medium",
        timeStyle: "short",
      });
    } catch {
      return iso;
    }
  };

  const handleBack = () => {
    stopAudio();
    if (step === "result") {
      navigateStep("selector");
    } else if (step === "selector") {
      navigateStep("language");
    } else if (step === "language") {
      navigateStep("landing");
    }
  };

  const transitionSpec = prefersReduced
    ? { duration: 0 }
    : { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <LazyMotion features={loadMotionFeatures}>
      <MotionConfig reducedMotion="user">
      <div className="mx-auto flex min-h-screen max-w-lg flex-col">
        <TopBar
          step={step}
          lang={lang}
          langOptions={LANG_OPTIONS}
          onBack={handleBack}
          onLogoClick={() => {
            stopAudio();
            navigateStep("landing");
          }}
          onLanguageChange={handleLanguageChange}
        />

        <main className="flex-1 space-y-4 px-4 py-4">
          {isOffline ? (
            <div className="flex items-center gap-2.5 rounded-2xl border border-turmeric/60 bg-turmeric-soft px-4 py-3 text-xs font-bold text-turmeric-dark shadow-soil-sm">
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t(lang, "offline_badge")}</span>
            </div>
          ) : null}

          {triggeredBanners.map((b) => (
            <div
              key={b.id}
              className="flex items-start justify-between gap-2.5 rounded-2xl border border-leaf/50 bg-leaf-soft px-4 py-3 text-xs font-bold text-forest shadow-soil-sm"
            >
              <div className="flex items-start gap-2">
                <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-leaf-dark" aria-hidden="true" />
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
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream-card text-soil"
                aria-label={t(lang, "dismiss")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}

          <AnimatePresence mode="wait" initial={false}>
            {step === "landing" && (
              <motion.div
                key="screen-landing"
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: -10 }}
                transition={transitionSpec}
              >
                <LandingScreen
                  lang={lang}
                  onGetStarted={() => navigateStep("language")}
                />
              </motion.div>
            )}

            {step === "language" && (
              <motion.div
                key="screen-language"
                initial={prefersReduced ? false : { opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, x: -18 }}
                transition={transitionSpec}
              >
                <LanguageScreen
                  lang={lang}
                  langOptions={LANG_OPTIONS}
                  onSelectLang={handleLanguageChange}
                  onContinue={() => navigateStep("selector")}
                />
              </motion.div>
            )}

            {step === "selector" && (
              <motion.div
                key="screen-selector"
                initial={prefersReduced ? false : { opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, x: -18 }}
                transition={transitionSpec}
              >
                <SelectorScreen
                  lang={lang}
                  indexData={indexData}
                  loading={loading}
                  loadError={loadError}
                  selectedCrop={selectedCrop}
                  selectedState={selectedState}
                  selectedMandi={selectedMandi}
                  activeStateObj={activeStateObj}
                  onSelectCrop={setSelectedCrop}
                  onSelectState={(nextState: string, firstMandi?: string) => {
                    setSelectedState(nextState);
                    if (firstMandi) setSelectedMandi(firstMandi);
                  }}
                  onSelectMandi={setSelectedMandi}
                  onRetry={fetchIndexAndSummary}
                  onShowResult={handleShowResult}
                />
              </motion.div>
            )}

            {step === "result" && (
              <motion.div
                key="screen-result"
                initial={prefersReduced ? false : { opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, x: -18 }}
                transition={transitionSpec}
                className="space-y-4 pb-6"
              >
                {loading && !seriesData ? (
                  <div className="space-y-4" aria-busy="true">
                    <div className="animate-shimmer h-64 rounded-[30px] bg-oat" />
                    <div className="animate-shimmer h-72 rounded-[28px] bg-oat" />
                    <span className="sr-only">{t(lang, "loading_data")}</span>
                  </div>
                ) : loadError && !seriesData ? (
                  <div className="rounded-[28px] border border-terracotta/40 bg-terracotta-soft p-6 text-center shadow-soil-md">
                    <AlertCircle className="mx-auto h-8 w-8 text-terracotta" />
                    <p className="mt-2.5 text-base font-bold text-terracotta">
                      {t(lang, "error_loading")}
                    </p>
                    <button
                      type="button"
                      onClick={() => loadSeries(selectedCrop, selectedMandi)}
                      className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-forest px-5 py-2.5 text-sm font-bold text-cream"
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
                      lang={lang}
                      isPlaying={isPlaying}
                      onToggleAudio={handleToggleAudio}
                    />

                    <RevealCard>
                      <PriceChart
                        history={seriesData.history}
                        forecast={seriesData.forecast}
                        lang={lang}
                      />
                    </RevealCard>

                    <NearbyMandisList mandis={seriesData.nearby_mandis} lang={lang} />

                    <RevealCard>
                      <BacktestPanel backtest={seriesData.backtest} lang={lang} />
                    </RevealCard>

                    <RevealCard>
                      <PriceAlertCard
                        cropId={seriesData.crop.id}
                        cropName={localizedName(seriesData.crop.name, lang)}
                        mandiId={seriesData.mandi.id}
                        mandiName={localizedName(seriesData.mandi.name, lang)}
                        stateId={seriesData.state.id}
                        currentPrice={seriesData.current_price}
                        lang={lang}
                        existingAlert={
                          alerts[`${seriesData.crop.id}_${seriesData.mandi.id}`] ?? null
                        }
                        onSaveAlert={handleSaveAlert}
                      />
                    </RevealCard>

                    <footer className="rounded-[24px] border border-soil-border bg-oat/80 p-4 text-xs font-semibold text-soil-muted">
                      <div className="flex items-center gap-2 text-soil">
                        <Database className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                        <span>
                          {t(lang, "source_label")}:{" "}
                          {t(lang, `source_${seriesData.data_source}`)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                        <span>
                          {t(lang, "price_date")}:{" "}
                          {formatFullDateLocalized(seriesData.latest_price_date, lang)}
                        </span>
                        <span>
                          {t(lang, "last_updated")}: {formatTimestamp(seriesData.last_updated)}
                        </span>
                      </div>
                    </footer>
                  </>
                ) : null}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
      </MotionConfig>
    </LazyMotion>
  );
}
