"""Generate a realistic 2+ year Karnataka mandi price seed dataset."""

from __future__ import annotations

import json
import math
from datetime import date, timedelta
from pathlib import Path
from typing import Any

import numpy as np

from config_loader import SEED_PATH, load_crops, load_states


# Deterministic per-mandi spatial price differentials (INR/quintal offset multipliers)
MANDI_PRICE_FACTOR: dict[str, dict[str, float]] = {
    "ragi": {
        "tumkur": 0.95,
        "bengaluru": 1.07,  # Consistently higher urban demand in Bengaluru (~70 km)
        "mysuru": 1.01,
        "hassan": 0.97,
        "mandya": 1.03,
    },
    "wheat": {
        "tumkur": 0.98,
        "bengaluru": 1.06,
        "mysuru": 1.02,
        "hassan": 0.96,
        "mandya": 1.00,
    },
    "onion": {
        "tumkur": 0.96,
        "bengaluru": 1.08,
        "mysuru": 1.02,
        "hassan": 0.95,
        "mandya": 0.99,
    },
    "tomato": {
        "tumkur": 0.97,
        "bengaluru": 1.05,
        "mysuru": 0.99,
        "hassan": 1.03,
        "mandya": 0.94,
    },
    "coconut": {
        "tumkur": 0.96,
        "bengaluru": 1.09,
        "mysuru": 1.02,
        "hassan": 0.95,
        "mandya": 1.01,
    },
}

# Phase shifts (in radians) so each crop peaks at realistic harvest/off-season months.
# Nov 26 is roughly day 330 of the year (~5.68 rad).
# For Ragi: trough around Nov (5.5 rad), rising strongly through Dec-Feb!
CROP_DYNAMICS: dict[str, dict[str, float]] = {
    "ragi": {
        "amp_yearly": 0.13,
        "phase_yearly": -5.5 + math.pi,  # trough near late Nov, rising Dec-Feb
        "amp_weekly": 0.025,
        "volatility": 0.014,
        "drift_per_year": 0.04,
    },
    "wheat": {
        "amp_yearly": 0.09,
        "phase_yearly": -5.4 + math.pi,  # gentle rise into winter
        "amp_weekly": 0.018,
        "volatility": 0.012,
        "drift_per_year": 0.03,
    },
    "onion": {
        "amp_yearly": 0.24,
        "phase_yearly": -5.6,  # peaking in late Nov, expected to cool down
        "amp_weekly": 0.035,
        "volatility": 0.035,
        "drift_per_year": 0.02,
    },
    "tomato": {
        "amp_yearly": 0.28,
        "phase_yearly": -5.2 + math.pi * 0.7,
        "amp_weekly": 0.045,
        "volatility": 0.05,
        "drift_per_year": 0.01,
    },
    "coconut": {
        "amp_yearly": 0.10,
        "phase_yearly": -5.3 + math.pi * 0.85,
        "amp_weekly": 0.015,
        "volatility": 0.012,
        "drift_per_year": 0.05,
    },
}


def generate_seed_dataset(
    end_date: date | None = None,
    num_days: int = 760,
    output_path: Path = SEED_PATH,
    seed: int = 42,
) -> list[dict[str, Any]]:
    """Generate 2+ years of realistic daily modal prices for pilot crops and mandis."""
    if end_date is None:
        end_date = date.today()

    rng = np.random.default_rng(seed)
    crops = load_crops()
    states = load_states()
    records: list[dict[str, Any]] = []

    start_date = end_date - timedelta(days=num_days - 1)

    for state in states:
        state_name = state["agmarknet_state"]
        for crop in crops:
            crop_id = crop["id"]
            commodity = crop["agmarknet_names"][0]
            base_price = float(crop["base_price_inr"])
            dyn = CROP_DYNAMICS[crop_id]
            min_p = float(crop["min_price_inr"])
            max_p = float(crop["max_price_inr"])

            for mandi in state["mandis"]:
                mandi_id = mandi["id"]
                market_name = mandi["agmarknet_markets"][0]
                mandi_factor = MANDI_PRICE_FACTOR.get(crop_id, {}).get(mandi_id, 1.0)

                ar_noise = 0.0
                shock = 0.0
                mandi_phase_jitter = float(rng.uniform(-0.12, 0.12))
                for offset in range(num_days):
                    current_day = start_date + timedelta(days=offset)
                    # Leave realistic Sunday market closures (~65% of Sundays omitted)
                    # but always include the final 3 days so "today" is present
                    if (
                        current_day.weekday() == 6
                        and offset < num_days - 3
                        and rng.random() < 0.65
                    ):
                        continue

                    day_of_year = current_day.timetuple().tm_yday
                    yearly = dyn["amp_yearly"] * math.cos(
                        (2 * math.pi * day_of_year / 365.25) + dyn["phase_yearly"] + mandi_phase_jitter
                    )
                    # Second harmonic for asymmetric harvest/lean supply waves
                    half_yearly = 0.25 * dyn["amp_yearly"] * math.sin(
                        (4 * math.pi * day_of_year / 365.25) + dyn["phase_yearly"] + mandi_phase_jitter
                    )
                    drift = dyn["drift_per_year"] * (offset / 365.25)

                    # Mean-reverting AR(1) disturbance + occasional decaying supply/demand shocks
                    ar_noise = 0.75 * ar_noise + float(rng.normal(0.0, dyn["volatility"]))
                    shock *= 0.82
                    if rng.random() < 0.025:
                        shock += float(rng.choice([-1.0, 1.0]) * rng.uniform(0.02, 0.045))
                    daily_jitter = float(rng.normal(0.0, dyn["volatility"] * 0.35))

                    multiplier = mandi_factor * (1.0 + yearly + half_yearly + drift + ar_noise + shock + daily_jitter)
                    modal_price = round(max(min_p, min(max_p, base_price * multiplier)) / 5.0) * 5.0

                    spread = max(30.0, round(modal_price * 0.06 / 5.0) * 5.0)
                    records.append(
                        {
                            "state": state_name,
                            "district": mandi["district"],
                            "market": market_name,
                            "commodity": commodity,
                            "arrival_date": current_day.strftime("%d/%m/%Y"),
                            "min_price": str(int(max(min_p * 0.85, modal_price - spread))),
                            "max_price": str(int(min(max_p * 1.1, modal_price + spread))),
                            "modal_price": str(int(modal_price)),
                        }
                    )

    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8") as f:
        json.dump(
            {
                "metadata": {
                    "generated_on": end_date.isoformat(),
                    "num_days": num_days,
                    "record_count": len(records),
                    "source": "Root Cause Karnataka realistic agricultural seed dataset",
                },
                "records": records,
            },
            f,
            ensure_ascii=False,
            indent=2,
        )
    return records


if __name__ == "__main__":
    generated = generate_seed_dataset()
    print(f"Generated {len(generated)} seed records at {SEED_PATH}")
