"""Build static JSON outputs in /public/data/ for the Next.js PWA."""

from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pandas as pd

from advisor import generate_advice
from backtest import backtest_series
from config_loader import (
    DATA_OUT_DIR,
    SEED_PATH,
    haversine_km,
    load_crops,
    load_languages,
    load_markets_config,
)
from fetch_prices import load_market_prices
from forecast import fit_and_forecast_series


def build_nearby_comparison(
    state: dict[str, Any],
    selected_mandi: dict[str, Any],
    latest_prices_for_crop: dict[str, dict[str, Any]],
    transport_cost_per_km: float,
    meaningful_pct: float,
    meaningful_inr: float,
) -> list[dict[str, Any]]:
    """Compute distance, price difference, and net gain vs nearby mandis in the same state."""
    current_entry = latest_prices_for_crop.get(selected_mandi["id"])
    if not current_entry:
        return []
    selected_price = float(current_entry["price"])
    comparisons: list[dict[str, Any]] = []

    for other in state["mandis"]:
        if other["id"] == selected_mandi["id"]:
            continue
        other_entry = latest_prices_for_crop.get(other["id"])
        if not other_entry:
            continue
        other_price = float(other_entry["price"])
        distance_km = haversine_km(
            selected_mandi["lat"],
            selected_mandi["lon"],
            other["lat"],
            other["lon"],
        )
        transport_cost = round(distance_km * transport_cost_per_km, 2)
        raw_diff = round(other_price - selected_price, 2)
        net_gain = round(raw_diff - transport_cost, 2)
        net_gain_pct = round((net_gain / selected_price) * 100.0, 2) if selected_price > 0 else 0.0
        is_better = net_gain >= meaningful_inr and net_gain_pct >= meaningful_pct

        comparisons.append(
            {
                "mandi_id": other["id"],
                "name": other["name"],
                "district": other["district"],
                "distance_km": distance_km,
                "current_price": other_price,
                "price_date": other_entry["date"],
                "price_diff": raw_diff,
                "estimated_transport_cost": transport_cost,
                "net_gain": net_gain,
                "net_gain_pct": net_gain_pct,
                "is_better": is_better,
            }
        )

    comparisons.sort(key=lambda item: item["net_gain"], reverse=True)
    return comparisons


def run_pipeline(
    demo_mode: bool = False,
    output_dir: Path = DATA_OUT_DIR,
    seed_path: Path = SEED_PATH,
) -> dict[str, Any]:
    """Run fetch -> clean -> forecast -> backtest -> advisor -> output generation."""
    crops = load_crops()
    markets_cfg = load_markets_config()
    languages_cfg = load_languages()

    df, data_source = load_market_prices(demo_mode=demo_mode, seed_path=seed_path)
    if df.empty:
        raise RuntimeError("No market price data available after fetch/fallback.")

    series_dir = output_dir / "series"
    series_dir.mkdir(parents=True, exist_ok=True)

    # Precompute latest price per (state, crop, mandi) for nearby comparison and summary
    latest_lookup: dict[tuple[str, str], dict[str, dict[str, Any]]] = {}
    for (state_id, crop_id, mandi_id), group in df.groupby(["state_id", "crop_id", "mandi_id"]):
        latest_row = group.sort_values("ds").iloc[-1]
        latest_lookup.setdefault((state_id, crop_id), {})[mandi_id] = {
            "price": round(float(latest_row["modal_price"]), 2),
            "date": pd.Timestamp(latest_row["ds"]).strftime("%Y-%m-%d"),
        }

    generated_at = datetime.now(timezone.utc).isoformat()
    latest_data_date = pd.Timestamp(df["ds"].max()).strftime("%Y-%m-%d")
    transport_rate = float(markets_cfg.get("transport_cost_per_km_per_quintal", 2.5))
    meaningful_pct = float(markets_cfg.get("meaningful_net_gain_pct", 3.0))
    meaningful_inr = float(markets_cfg.get("meaningful_net_gain_inr", 75.0))

    summary_prices: dict[str, dict[str, Any]] = {}
    backtest_all: dict[str, dict[str, Any]] = {}
    generated_count = 0

    for state in markets_cfg["states"]:
        state_id = state["id"]
        for crop in crops:
            crop_id = crop["id"]
            crop_latest = latest_lookup.get((state_id, crop_id), {})
            min_floor = float(crop.get("min_price_inr", 100)) * 0.5
            for mandi in state["mandis"]:
                mandi_id = mandi["id"]
                sub = df[
                    (df["state_id"] == state_id)
                    & (df["crop_id"] == crop_id)
                    & (df["mandi_id"] == mandi_id)
                ].sort_values("ds")

                if sub.empty:
                    continue

                forecast_points, _ = fit_and_forecast_series(
                    sub,
                    horizon_days=28,
                    min_price_floor=min_floor,
                )
                backtest_metrics = backtest_series(
                    sub,
                    horizon_days=14,
                    min_price_floor=min_floor,
                )

                # Keep last 90 days of history for fast mobile JSON loads
                recent_df = sub.tail(90)
                history = [
                    {
                        "date": pd.Timestamp(row["ds"]).strftime("%Y-%m-%d"),
                        "price": round(float(row["modal_price"]), 2),
                        "min_price": round(float(row["min_price"]), 2),
                        "max_price": round(float(row["max_price"]), 2),
                    }
                    for _, row in recent_df.iterrows()
                ]

                current_price = history[-1]["price"]
                prev_7d = history[-8]["price"] if len(history) >= 8 else history[0]["price"]
                change_7d_pct = (
                    round(((current_price - prev_7d) / prev_7d) * 100.0, 2) if prev_7d > 0 else 0.0
                )

                nearby = build_nearby_comparison(
                    state=state,
                    selected_mandi=mandi,
                    latest_prices_for_crop=crop_latest,
                    transport_cost_per_km=transport_rate,
                    meaningful_pct=meaningful_pct,
                    meaningful_inr=meaningful_inr,
                )

                advice = generate_advice(
                    current_price=current_price,
                    forecast=forecast_points,
                    crop=crop,
                    backtest=backtest_metrics,
                    nearby_mandis=nearby,
                )

                key = f"{crop_id}_{mandi_id}"
                payload = {
                    "id": key,
                    "crop": crop,
                    "state": {"id": state_id, "name": state["name"]},
                    "mandi": mandi,
                    "last_updated": generated_at,
                    "latest_price_date": history[-1]["date"],
                    "data_source": data_source,
                    "current_price": current_price,
                    "change_7d_pct": change_7d_pct,
                    "history": history,
                    "forecast": forecast_points,
                    "backtest": backtest_metrics,
                    "advice": advice,
                    "nearby_mandis": nearby,
                }

                out_file = series_dir / f"{key}.json"
                with out_file.open("w", encoding="utf-8") as f:
                    json.dump(payload, f, ensure_ascii=False, indent=2)

                backtest_all[key] = backtest_metrics
                summary_prices[key] = {
                    "crop_id": crop_id,
                    "mandi_id": mandi_id,
                    "state_id": state_id,
                    "current_price": current_price,
                    "latest_price_date": history[-1]["date"],
                    "change_7d_pct": change_7d_pct,
                    "action": advice["action"],
                    "confidence": advice["confidence"],
                }
                generated_count += 1

    beats_count = sum(1 for m in backtest_all.values() if m.get("prophet_beats_baselines"))
    with (output_dir / "backtest_results.json").open("w", encoding="utf-8") as f:
        json.dump(
            {
                "generated_at": generated_at,
                "data_source": data_source,
                "series_count": len(backtest_all),
                "prophet_beats_baselines_count": beats_count,
                "series": backtest_all,
            },
            f,
            ensure_ascii=False,
            indent=2,
        )

    index_payload = {
        "generated_at": generated_at,
        "latest_price_date": latest_data_date,
        "data_source": data_source,
        "demo_mode": data_source != "agmarknet_live",
        "languages": languages_cfg["languages"],
        "default_language": languages_cfg["default_language"],
        "crops": crops,
        "states": markets_cfg["states"],
    }
    with (output_dir / "index.json").open("w", encoding="utf-8") as f:
        json.dump(index_payload, f, ensure_ascii=False, indent=2)

    with (output_dir / "summary.json").open("w", encoding="utf-8") as f:
        json.dump(
            {
                "generated_at": generated_at,
                "latest_price_date": latest_data_date,
                "data_source": data_source,
                "prices": summary_prices,
            },
            f,
            ensure_ascii=False,
            indent=2,
        )

    print(
        f"Built {generated_count} series JSON files + backtest_results.json + index.json + summary.json "
        f"(source={data_source}, prophet_beats_baselines={beats_count}/{len(backtest_all)}) in {output_dir}"
    )
    return index_payload


def main() -> None:
    parser = argparse.ArgumentParser(description="Build Root Cause static JSON outputs.")
    parser.add_argument("--demo", action="store_true", help="Force offline seed dataset mode.")
    args = parser.parse_args()
    run_pipeline(demo_mode=args.demo)


if __name__ == "__main__":
    main()
