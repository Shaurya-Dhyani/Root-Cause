"""Unit tests for data cleaning, validation, deduplication, and seed fallback."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fetch_prices import clean_records, load_market_prices, parse_arrival_date  # noqa: E402


def test_parse_arrival_date_formats() -> None:
    assert parse_arrival_date("26/11/2026").strftime("%Y-%m-%d") == "2026-11-26"
    assert parse_arrival_date("2026-11-26").strftime("%Y-%m-%d") == "2026-11-26"
    assert parse_arrival_date("26-11-2026").strftime("%Y-%m-%d") == "2026-11-26"
    assert parse_arrival_date("not-a-date") is None
    assert parse_arrival_date(None) is None


def test_clean_records_drops_bad_rows_and_deduplicates() -> None:
    raw = [
        # Valid Tumkur Ragi row
        {
            "state": "Karnataka",
            "market": "Tumkur",
            "commodity": "Ragi (Finger Millet)",
            "arrival_date": "20/11/2026",
            "min_price": "3200",
            "max_price": "3600",
            "modal_price": "3400",
        },
        # Duplicate date with slightly different price -> median = 3500
        {
            "state": "Karnataka",
            "market": "Tumakuru",
            "commodity": "Ragi",
            "arrival_date": "2026-11-20",
            "min_price": "3400",
            "max_price": "3800",
            "modal_price": "3600",
        },
        # Negative / zero / non-numeric modal prices -> dropped
        {
            "state": "Karnataka",
            "market": "Tumkur",
            "commodity": "Ragi",
            "arrival_date": "21/11/2026",
            "modal_price": "-100",
        },
        {
            "state": "Karnataka",
            "market": "Tumkur",
            "commodity": "Ragi",
            "arrival_date": "22/11/2026",
            "modal_price": "NR",
        },
        # Extreme typo outlier (e.g., 350000 instead of 3500) -> dropped
        {
            "state": "Karnataka",
            "market": "Tumkur",
            "commodity": "Ragi",
            "arrival_date": "23/11/2026",
            "modal_price": "350000",
        },
        # Unknown crop / market -> dropped
        {
            "state": "Karnataka",
            "market": "UnknownMarket",
            "commodity": "Ragi",
            "arrival_date": "24/11/2026",
            "modal_price": "3400",
        },
    ]

    cleaned = clean_records(raw)
    assert len(cleaned) == 1
    row = cleaned.iloc[0]
    assert row["state_id"] == "karnataka"
    assert row["mandi_id"] == "tumkur"
    assert row["crop_id"] == "ragi"
    assert row["modal_price"] == 3500.0


def test_clean_records_handles_rolling_spike_outlier() -> None:
    raw = []
    for day in range(1, 16):
        price = "14000" if day == 8 else "3400"  # >3x local median spike within crop bounds
        raw.append(
            {
                "state": "Karnataka",
                "market": "Tumkur",
                "commodity": "Ragi",
                "arrival_date": f"{day:02d}/11/2026",
                "min_price": "3200",
                "max_price": "3600",
                "modal_price": price,
            }
        )
    # Note: 14000 > 5200 * 2.5 (13000) is caught by crop sanity bound; test 9000 spike on Onion (max=6500)
    onion_raw = []
    for day in range(1, 16):
        price = "9000" if day == 8 else "2200"  # 9000 < 6500*2.5, but > 3x rolling median (2200)
        onion_raw.append(
            {
                "state": "Karnataka",
                "market": "Tumkur",
                "commodity": "Onion",
                "arrival_date": f"{day:02d}/11/2026",
                "modal_price": price,
            }
        )
    cleaned = clean_records(onion_raw)
    assert len(cleaned) == 14
    assert 9000.0 not in cleaned["modal_price"].tolist()


def test_clean_records_handles_live_apmc_and_ragi_aliases() -> None:
    raw = [
        {
            "state": "Karnataka",
            "market": "Tumkur APMC",
            "commodity": "Ragi(Finger Millet)",
            "arrival_date": "26/11/2026",
            "min_price": 3300,
            "max_price": 3600,
            "modal_price": 3450,
        },
        {
            "state": "Karnataka",
            "market": "Binny Mill (FF&V) Bengaluru APMC",
            "commodity": "Onion",
            "arrival_date": "26/11/2026",
            "min_price": 2400,
            "max_price": 3100,
            "modal_price": 2800,
        },
    ]
    cleaned = clean_records(raw)
    assert len(cleaned) == 2
    assert set(cleaned["mandi_id"]) == {"tumkur", "bengaluru"}
    assert set(cleaned["crop_id"]) == {"ragi", "onion"}


def test_load_market_prices_demo_mode_uses_seed() -> None:
    df, source = load_market_prices(demo_mode=True)
    assert source == "seed_demo"
    assert not df.empty
    assert set(["ragi", "wheat", "onion", "tomato", "coconut"]).issubset(set(df["crop_id"].unique()))
    assert set(["tumkur", "bengaluru", "mysuru", "hassan", "mandya"]).issubset(
        set(df["mandi_id"].unique())
    )
