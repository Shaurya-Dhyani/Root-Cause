"""Shared configuration and path utilities for the Root Cause pipeline."""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
CONFIG_DIR = ROOT_DIR / "config"
PIPELINE_DIR = ROOT_DIR / "pipeline"
SEED_PATH = PIPELINE_DIR / "seed" / "karnataka_seed.json"
PUBLIC_DIR = ROOT_DIR / "public"
DATA_OUT_DIR = PUBLIC_DIR / "data"
AUDIO_OUT_DIR = PUBLIC_DIR / "audio"


def load_json(path: Path) -> Any:
    """Load JSON from disk with UTF-8 encoding."""
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def load_crops() -> list[dict[str, Any]]:
    """Return configured crop definitions."""
    return load_json(CONFIG_DIR / "crops.json")["crops"]


def load_markets_config() -> dict[str, Any]:
    """Return full markets configuration including transport parameters."""
    return load_json(CONFIG_DIR / "markets.json")


def load_states() -> list[dict[str, Any]]:
    """Return configured states and their mandis."""
    return load_markets_config()["states"]


def load_languages() -> dict[str, Any]:
    """Return configured language definitions."""
    return load_json(CONFIG_DIR / "languages.json")


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate great-circle distance between two coordinates in kilometers."""
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)
    a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 1)
