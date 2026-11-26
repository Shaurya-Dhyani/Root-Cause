# Root Cause

**Root Cause** is a mobile-first Progressive Web App (PWA) that helps Indian farmers decide whether to **sell their crop now or wait**, using daily mandi (market) price forecasts, backtest-calibrated confidence levels, nearby mandi comparisons, and spoken audio advice in local languages.

- **Pilot region:** Karnataka (`Tumkur`, `Bengaluru`, `Mysuru`, `Hassan`, `Mandya`)
- **Pilot crops:** Ragi, Wheat, Onion, Tomato, Coconut
- **Languages:** Kannada (`kn`), Hindi (`hi`), English (`en`)
- **Architecture:** Zero database and zero backend server — a Python data pipeline precomputes static JSON (`/public/data/`) and MP3 audio (`/public/audio/`) for a static Next.js PWA hosted on Vercel Hobby. **No LLM is used anywhere in the advisory logic.**

---

## Repository Structure

```text
├── config/
│   ├── crops.json              # Crop definitions, perishability, hold limits, Agmarknet aliases
│   ├── markets.json            # States, mandis, coordinates, transport cost rules
│   └── languages.json          # Supported languages and edge-tts voice IDs
├── pipeline/
│   ├── config_loader.py        # Shared config and Haversine distance helpers
│   ├── generate_seed.py        # Generates 2+ year Karnataka offline seed dataset
│   ├── seed/karnataka_seed.json
│   ├── fetch_prices.py         # data.gov.in Agmarknet client, cleaner, and seed fallback
│   ├── forecast.py             # Meta Prophet per crop-mandi pair (28-day horizon)
│   ├── backtest.py             # Rolling-origin backtest (Naive vs 7-day MA vs Prophet)
│   ├── advisor.py              # Deterministic Sell/Wait rule engine + nearby mandi comparison
│   ├── tts_generate.py         # edge-tts MP3 generator (kn-IN, hi-IN, en-IN)
│   ├── build_outputs.py        # Orchestrates pipeline -> /public/data/
│   ├── requirements.txt
│   └── tests/
│       ├── test_cleaning.py
│       └── test_advisor.py
├── app/
│   ├── i18n/{kn,hi,en}.json    # Farmer-friendly UI & advice templates ("needs native review" on kn/hi)
│   ├── components/             # AdviceCard, PriceChart, NearbyMandisList, BacktestPanel, PriceAlertCard
│   ├── types/market.ts
│   └── page.tsx                # 3-screen mobile-first flow (Language -> Selector -> Result)
├── public/
│   ├── data/                   # Precomputed index.json, summary.json, backtest_results.json, series/*.json
│   ├── audio/{kn,hi,en}/       # Pre-generated MP3 advice clips
│   ├── icons/                  # PWA icons (192x192, 512x512)
│   ├── manifest.json           # Web App Manifest
│   └── sw.js                   # Service Worker for offline caching
└── .github/workflows/daily.yml # Runs daily at 6:30 PM IST (13:00 UTC)
```

---

## Environment Variables

| Variable | Required? | Purpose |
| --- | --- | --- |
| `DATA_GOV_API_KEY` | Optional locally; recommended in GitHub Secrets | API key for `data.gov.in` Agmarknet resource `9ef84268-d588-465a-a308-a864a43d0070`. Never hardcode it. If unset or if the API fails, the pipeline falls back to `pipeline/seed/karnataka_seed.json`. |
| `DEMO_MODE` | Optional (`1`) | Forces offline seed mode even if `DATA_GOV_API_KEY` is set. |

---

## Local Setup & Running the Pipeline

### 1. Python Pipeline

Requires Python 3.11+ (tested on 3.12 / 3.14).

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r pipeline/requirements.txt
```

Run unit tests:

```bash
pytest pipeline/tests -v
```

Run in **Demo Mode** (100% offline using `pipeline/seed/karnataka_seed.json`):

```bash
python pipeline/build_outputs.py --demo
```

Run with the **live data.gov.in API** (falls back to seed data automatically on error):

```bash
export DATA_GOV_API_KEY="your-api-key-here"
python pipeline/build_outputs.py
```

Generate spoken MP3 advice files (requires internet access for `edge-tts`; browser falls back to Web Speech API if any MP3 is missing):

```bash
python pipeline/tts_generate.py
```

### 2. Next.js Frontend

Requires Node.js 20+ (LTS v22 recommended).

```bash
npm install
npm run dev
```

Open `http://localhost:3000` on a mobile viewport (or Chrome DevTools mobile emulation).

To verify the static production export used for Vercel Hobby:

```bash
npm run build
```

This outputs static files into `out/`.

---

## Extending Root Cause (Config-Only Changes)

### Add a New Crop
1. Add an entry to `config/crops.json` with `id`, localized `name` (`en`, `kn`, `hi`, ...), `agmarknet_names`, `perishability` (`storable`, `semi_perishable`, or `perishable`), `max_hold_days`, and `forecast_horizon_days`.
2. Re-run `python pipeline/build_outputs.py` and `python pipeline/tts_generate.py`.

### Add a New State or Mandi
1. Add the state or mandi under `states` in `config/markets.json` with `id`, localized `name`, `agmarknet_state`, `agmarknet_markets`, `lat`, and `lon`.
2. Re-run `python pipeline/build_outputs.py` and `python pipeline/tts_generate.py`.

### Add a New Language
1. Add the language entry to `config/languages.json` (`code`, `name`, `native_name`, `tts_voice`, `speech_lang`).
2. Create `app/i18n/<code>.json` modeled on `app/i18n/en.json` and register it in `app/i18n/index.ts`.
3. Add localized crop/state/mandi names for that language code in `config/crops.json` and `config/markets.json`.
4. Re-run `python pipeline/build_outputs.py` and `python pipeline/tts_generate.py`.

---

## Deploying to Vercel Hobby

1. Push this repository to GitHub.
2. In Vercel, click **Add New Project** and import the GitHub repository.
3. Keep the default Next.js build settings (`npm run build`). Because `next.config.ts` sets `output: "export"`, Vercel deploys a pure static site with zero serverless runtime cost.
4. In GitHub repository **Settings → Secrets and variables → Actions**, add `DATA_GOV_API_KEY`.
5. Every day at **6:30 PM IST (`13:00 UTC`)**, `.github/workflows/daily.yml` fetches fresh prices, runs Prophet + backtesting + deterministic advice, regenerates MP3s, and commits updated `/public/data` and `/public/audio` files so Vercel automatically redeploys.

---

## Design Decisions & Notes

- **Static Export (`output: "export"`):** Keeps hosting 100% static on Vercel Hobby with zero database/server dependencies and straightforward Service Worker caching.
- **Honest Backtest Calibration:** `pipeline/backtest.py` compares Prophet against Naive Persistence and 7-Day Moving Average across rolling cutoffs. When Prophet does not beat both baselines on MAE and MAPE, `advisor.py` lowers the confidence level and the UI surfaces that explicitly.
- **Nearby Mandi Comparison:** Uses Haversine distance between mandi coordinates and deducts an estimated `₹2.5/km/quintal` transport cost (`config/markets.json`) before flagging a nearby mandi as meaningfully better (`>= ₹75` and `>= 3%` net gain).
- **Translation Review Markers:** Every translated string in `app/i18n/kn.json` and `app/i18n/hi.json` carries `"_comment": "needs native review"` for verification by native Kannada and Hindi agricultural speakers before field rollout.
