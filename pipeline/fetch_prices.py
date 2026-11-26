"""Fetch and clean daily mandi prices from data.gov.in Agmarknet API with seed fallback."""

from __future__ import annotations

import json
import os
import socket
import time
from datetime import datetime
from pathlib import Path
from typing import Any

import pandas as pd
import requests
import urllib3.util.connection as urllib3_conn

from config_loader import SEED_PATH, load_crops, load_states

AGMARKNET_RESOURCE_ID = "9ef84268-d588-465a-a308-a864a43d0070"
AGMARKNET_ENDPOINT = f"https://api.data.gov.in/resource/{AGMARKNET_RESOURCE_ID}"


def _build_lookup_maps() -> tuple[dict[str, dict[str, Any]], dict[str, tuple[str, dict[str, Any]]]]:
    """Map normalized commodity and market aliases back to canonical config IDs."""
    crop_map: dict[str, dict[str, Any]] = {}
    for crop in load_crops():
        for name in crop.get("agmarknet_names", []):
            crop_map[name.strip().lower()] = crop
        crop_map[crop["id"].strip().lower()] = crop

    market_map: dict[str, tuple[str, dict[str, Any]]] = {}
    for state in load_states():
        state_id = state["id"]
        for mandi in state["mandis"]:
            for name in mandi.get("agmarknet_markets", []):
                market_map[(state["agmarknet_state"].strip().lower(), name.strip().lower())] = (
                    state_id,
                    mandi,
                )
            market_map[(state["agmarknet_state"].strip().lower(), mandi["id"].strip().lower())] = (
                state_id,
                mandi,
            )
    return crop_map, market_map


def parse_arrival_date(raw_date: Any) -> pd.Timestamp | None:
    """Parse Agmarknet dates in DD/MM/YYYY, YYYY-MM-DD, or DD-MM-YYYY format."""
    if raw_date is None or (isinstance(raw_date, float) and pd.isna(raw_date)):
        return None
    text = str(raw_date).strip()
    if not text:
        return None
    for fmt in ("%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y", "%Y/%m/%d"):
        try:
            return pd.Timestamp(datetime.strptime(text, fmt).date())
        except ValueError:
            continue
    parsed = pd.to_datetime(text, dayfirst=True, errors="coerce")
    if pd.isna(parsed):
        return None
    return pd.Timestamp(parsed.date())


def clean_records(raw_records: list[dict[str, Any]]) -> pd.DataFrame:
    """Validate, normalize, deduplicate, and filter outliers from mandi price rows."""
    columns = [
        "state_id",
        "mandi_id",
        "crop_id",
        "ds",
        "modal_price",
        "min_price",
        "max_price",
    ]
    if not raw_records:
        return pd.DataFrame(columns=columns)

    crop_map, market_map = _build_lookup_maps()
    cleaned_rows: list[dict[str, Any]] = []

    for row in raw_records:
        if not isinstance(row, dict):
            continue

        raw_state = str(row.get("state", "")).strip().lower()
        raw_market = str(row.get("market", "")).strip().lower()
        raw_commodity = str(row.get("commodity", "")).strip().lower()

        crop = crop_map.get(raw_commodity)
        market_entry = market_map.get((raw_state, raw_market))
        if market_entry is None and raw_market.endswith(" apmc"):
            market_entry = market_map.get(
                (raw_state, raw_market.removesuffix(" apmc").strip())
            )
        if crop is None or market_entry is None:
            continue

        ds = parse_arrival_date(row.get("arrival_date"))
        if ds is None:
            continue

        try:
            modal_val = float(str(row.get("modal_price", "")).replace(",", "").strip())
        except (TypeError, ValueError):
            continue

        if pd.isna(modal_val) or modal_val <= 0:
            continue

        # Sanity bounds per crop to drop obvious decimal/typo errors (e.g. 350000 instead of 3500)
        min_allowed = float(crop.get("min_price_inr", 100)) * 0.25
        max_allowed = float(crop.get("max_price_inr", 25000)) * 2.5
        if modal_val < min_allowed or modal_val > max_allowed:
            continue

        def _parse_opt(val: Any, fallback: float) -> float:
            try:
                num = float(str(val).replace(",", "").strip())
                return num if (not pd.isna(num) and num > 0) else fallback
            except (TypeError, ValueError):
                return fallback

        min_val = _parse_opt(row.get("min_price"), modal_val)
        max_val = _parse_opt(row.get("max_price"), modal_val)
        if min_val > modal_val:
            min_val = modal_val
        if max_val < modal_val:
            max_val = modal_val

        state_id, mandi = market_entry
        cleaned_rows.append(
            {
                "state_id": state_id,
                "mandi_id": mandi["id"],
                "crop_id": crop["id"],
                "ds": ds,
                "modal_price": round(modal_val, 2),
                "min_price": round(min_val, 2),
                "max_price": round(max_val, 2),
            }
        )

    if not cleaned_rows:
        return pd.DataFrame(columns=columns)

    df = pd.DataFrame(cleaned_rows)
    # Deduplicate same (state, mandi, crop, date) by taking median modal price
    df = (
        df.groupby(["state_id", "mandi_id", "crop_id", "ds"], as_index=False)
        .agg({"modal_price": "median", "min_price": "min", "max_price": "max"})
        .sort_values(["crop_id", "mandi_id", "ds"])
        .reset_index(drop=True)
    )

    # Hampel-style rolling outlier guard per series (replaces extreme >3x median spikes)
    filtered_groups: list[pd.DataFrame] = []
    for _, group in df.groupby(["state_id", "mandi_id", "crop_id"], sort=False):
        g = group.copy()
        rolling_med = g["modal_price"].rolling(window=15, min_periods=3, center=True).median()
        ratio = g["modal_price"] / rolling_med.replace(0, pd.NA)
        keep_mask = ratio.isna() | ((ratio >= 0.3) & (ratio <= 3.0))
        filtered_groups.append(g[keep_mask])

    return pd.concat(filtered_groups, ignore_index=True) if filtered_groups else df


def load_seed_records(seed_path: Path = SEED_PATH) -> list[dict[str, Any]]:
    """Load fallback records from the local Karnataka seed JSON."""
    with seed_path.open("r", encoding="utf-8") as f:
        payload = json.load(f)
    if isinstance(payload, dict) and "records" in payload:
        return payload["records"]
    if isinstance(payload, list):
        return payload
    return []


def fetch_from_agmarknet(
    api_key: str,
    state_name: str,
    commodity_name: str | None = None,
    limit: int = 100,
    max_pages: int = 20,
    timeout_s: int = 20,
) -> list[dict[str, Any]]:
    """Pull paginated records for a state (and optional commodity) from data.gov.in with retry/backoff."""
    # Prefer IPv4 and a browser-compatible User-Agent so api.data.gov.in does not stall
    urllib3_conn.allowed_gai_family = lambda: socket.AF_INET
    headers = {"User-Agent": "Mozilla/5.0", "Accept": "application/json"}

    all_records: list[dict[str, Any]] = []
    offset = 0

    for _ in range(max_pages):
        params: dict[str, Any] = {
            "api-key": api_key,
            "format": "json",
            "limit": limit,
            "offset": offset,
            "filters[state]": state_name,
        }
        if commodity_name:
            params["filters[commodity]"] = commodity_name

        response_json: dict[str, Any] | None = None
        for attempt in range(3):
            try:
                resp = requests.get(
                    AGMARKNET_ENDPOINT,
                    params=params,
                    headers=headers,
                    timeout=timeout_s,
                )
                if resp.status_code == 429 or resp.status_code >= 500:
                    time.sleep(1.5 * (2**attempt))
                    continue
                resp.raise_for_status()
                response_json = resp.json()
                break
            except requests.RequestException:
                if attempt == 2:
                    raise
                time.sleep(1.5 * (2**attempt))

        if not response_json:
            break
        batch = response_json.get("records", [])
        if not batch:
            break
        all_records.extend(batch)
        if len(batch) < limit:
            break
        offset += limit
        time.sleep(0.25)

    return all_records


def load_market_prices(
    demo_mode: bool = False,
    seed_path: Path = SEED_PATH,
) -> tuple[pd.DataFrame, str]:
    """Load cleaned mandi price history, preferring live API unless demo_mode or API failure."""
    seed_raw = load_seed_records(seed_path)
    seed_df = clean_records(seed_raw)

    api_key = os.environ.get("DATA_GOV_API_KEY", "").strip()
    if demo_mode or os.environ.get("DEMO_MODE") == "1" or not api_key:
        return seed_df, "seed_demo"

    live_records: list[dict[str, Any]] = []
    try:
        states = load_states()
        for state in states:
            live_records.extend(
                fetch_from_agmarknet(
                    api_key=api_key,
                    state_name=state["agmarknet_state"],
                )
            )
    except Exception as exc:  # noqa: BLE001
        print(f"[fetch_prices] API fetch failed ({exc}); falling back to seed dataset.")
        return seed_df, "seed_fallback"

    live_df = clean_records(live_records)
    if live_df.empty:
        print("[fetch_prices] API returned zero usable pilot records; using seed dataset.")
        return seed_df, "seed_fallback"

    # Combine seed history with fresh live records so Prophet always has >= 2 years of history
    combined = pd.concat([seed_df, live_df], ignore_index=True)
    combined = (
        combined.sort_values("ds")
        .drop_duplicates(subset=["state_id", "mandi_id", "crop_id", "ds"], keep="last")
        .sort_values(["crop_id", "mandi_id", "ds"])
        .reset_index(drop=True)
    )
    return combined, "agmarknet_live"
