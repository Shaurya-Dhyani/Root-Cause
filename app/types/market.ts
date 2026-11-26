import type { LangCode } from "../i18n";

export interface LanguageOption {
  code: LangCode;
  name: string;
  native_name: string;
  tts_voice: string;
  speech_lang: string;
}

export interface CropInfo {
  id: string;
  name: Record<string, string>;
  unit: string;
  perishability: "storable" | "semi_perishable" | "perishable";
  max_hold_days: number;
  forecast_horizon_days: number;
  icon: string;
}

export interface MandiInfo {
  id: string;
  name: Record<string, string>;
  district: string;
  lat: number;
  lon: number;
}

export interface StateInfo {
  id: string;
  name: Record<string, string>;
  mandis: MandiInfo[];
}

export interface MarketIndex {
  generated_at: string;
  latest_price_date: string;
  data_source: string;
  demo_mode: boolean;
  languages: LanguageOption[];
  default_language: LangCode;
  crops: CropInfo[];
  states: StateInfo[];
}

export interface HistoryPoint {
  date: string;
  price: number;
  min_price: number;
  max_price: number;
}

export interface ForecastPoint {
  date: string;
  yhat: number;
  yhat_lower: number;
  yhat_upper: number;
}

export interface ModelMetrics {
  mae: number;
  mape: number;
}

export interface BacktestMetrics {
  folds_evaluated: number;
  horizon_days: number;
  points_evaluated: number;
  models: {
    naive: ModelMetrics;
    ma7: ModelMetrics;
    prophet: ModelMetrics;
  };
  best_baseline_mae?: number;
  best_baseline_mape?: number;
  prophet_beats_baselines: boolean;
}

export interface NearbyMandi {
  mandi_id: string;
  name: Record<string, string>;
  district: string;
  distance_km: number;
  current_price: number;
  price_date: string;
  price_diff: number;
  estimated_transport_cost: number;
  net_gain: number;
  net_gain_pct: number;
  is_better: boolean;
}

export interface AdviceOutput {
  action: "WAIT" | "SELL_NOW";
  confidence: "High" | "Medium" | "Low";
  reason_code: string;
  horizon_days: number;
  expected_change_pct: number;
  peak_price: number;
  peak_date: string | null;
  confidence_downgraded_by_backtest: boolean;
  better_nearby_mandi: NearbyMandi | null;
}

export interface SeriesData {
  id: string;
  crop: CropInfo;
  state: { id: string; name: Record<string, string> };
  mandi: MandiInfo;
  last_updated: string;
  latest_price_date: string;
  data_source: string;
  current_price: number;
  change_7d_pct: number;
  history: HistoryPoint[];
  forecast: ForecastPoint[];
  backtest: BacktestMetrics;
  advice: AdviceOutput;
  nearby_mandis: NearbyMandi[];
}

export interface SummaryPriceEntry {
  crop_id: string;
  mandi_id: string;
  state_id: string;
  current_price: number;
  latest_price_date: string;
  change_7d_pct: number;
  action: "WAIT" | "SELL_NOW";
  confidence: "High" | "Medium" | "Low";
}

export interface SummaryIndex {
  generated_at: string;
  latest_price_date: string;
  data_source: string;
  prices: Record<string, SummaryPriceEntry>;
}

export interface PriceAlertRule {
  id: string;
  crop_id: string;
  mandi_id: string;
  state_id: string;
  target_price: number;
  enabled: boolean;
  created_at: string;
}
