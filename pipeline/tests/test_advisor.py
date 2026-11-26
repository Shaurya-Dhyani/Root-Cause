"""Unit tests for the deterministic advisory rule engine."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from advisor import generate_advice  # noqa: E402


def _make_forecast(start_price: float, daily_step: float, days: int = 21) -> list[dict]:
    points = []
    for i in range(1, days + 1):
        yhat = round(start_price + daily_step * i, 2)
        points.append(
            {
                "date": f"2026-12-{i:02d}",
                "yhat": yhat,
                "yhat_lower": round(yhat * 0.96, 2),
                "yhat_upper": round(yhat * 1.04, 2),
            }
        )
    return points


STORABLE_RAGI = {
    "id": "ragi",
    "perishability": "storable",
    "max_hold_days": 30,
    "forecast_horizon_days": 21,
}

PERISHABLE_TOMATO = {
    "id": "tomato",
    "perishability": "perishable",
    "max_hold_days": 4,
    "forecast_horizon_days": 14,
}

SEMI_ONION = {
    "id": "onion",
    "perishability": "semi_perishable",
    "max_hold_days": 10,
    "forecast_horizon_days": 14,
}


def test_storable_crop_wait_with_high_confidence_when_prophet_beats_baselines() -> None:
    forecast = _make_forecast(start_price=3300.0, daily_step=15.0, days=21)  # +9.5% rise
    backtest = {"prophet_beats_baselines": True, "models": {"prophet": {"mae": 60.0, "mape": 2.0}}}
    nearby = [
        {
            "mandi_id": "bengaluru",
            "name": {"en": "Bengaluru"},
            "distance_km": 65.8,
            "current_price": 3800.0,
            "net_gain": 335.5,
            "net_gain_pct": 10.17,
            "is_better": True,
        }
    ]
    advice = generate_advice(
        current_price=3300.0,
        forecast=forecast,
        crop=STORABLE_RAGI,
        backtest=backtest,
        nearby_mandis=nearby,
    )
    assert advice["action"] == "WAIT"
    assert advice["confidence"] == "High"
    assert advice["reason_code"] == "PRICE_EXPECTED_TO_RISE"
    assert advice["confidence_downgraded_by_backtest"] is False
    assert advice["better_nearby_mandi"]["mandi_id"] == "bengaluru"


def test_confidence_downgraded_when_prophet_does_not_beat_baselines() -> None:
    forecast = _make_forecast(start_price=3300.0, daily_step=15.0, days=21)
    backtest = {"prophet_beats_baselines": False, "models": {"prophet": {"mae": 180.0, "mape": 5.5}}}
    advice = generate_advice(
        current_price=3300.0,
        forecast=forecast,
        crop=STORABLE_RAGI,
        backtest=backtest,
        nearby_mandis=[],
    )
    assert advice["action"] == "WAIT"
    assert advice["confidence"] == "Medium"
    assert advice["confidence_downgraded_by_backtest"] is True


def test_perishable_tomato_always_recommends_sell_now() -> None:
    forecast = _make_forecast(start_price=2000.0, daily_step=40.0, days=14)  # Even with rising prices
    backtest = {"prophet_beats_baselines": True, "models": {"prophet": {"mae": 90.0, "mape": 4.0}}}
    advice = generate_advice(
        current_price=2000.0,
        forecast=forecast,
        crop=PERISHABLE_TOMATO,
        backtest=backtest,
        nearby_mandis=[],
    )
    assert advice["action"] == "SELL_NOW"
    assert advice["reason_code"] == "PERISHABLE_HOLD_RISKY"
    assert advice["horizon_days"] == 4


def test_falling_price_triggers_sell_now() -> None:
    forecast = _make_forecast(start_price=2600.0, daily_step=-12.0, days=21)  # Falling
    backtest = {"prophet_beats_baselines": True, "models": {"prophet": {"mae": 50.0, "mape": 2.0}}}
    advice = generate_advice(
        current_price=2600.0,
        forecast=forecast,
        crop=STORABLE_RAGI,
        backtest=backtest,
        nearby_mandis=[],
    )
    assert advice["action"] == "SELL_NOW"
    assert advice["reason_code"] == "PRICE_EXPECTED_TO_DROP"


def test_flat_market_triggers_sell_now() -> None:
    forecast = _make_forecast(start_price=2600.0, daily_step=1.0, days=21)  # < 1% change
    backtest = {"prophet_beats_baselines": True, "models": {"prophet": {"mae": 40.0, "mape": 1.5}}}
    advice = generate_advice(
        current_price=2600.0,
        forecast=forecast,
        crop=STORABLE_RAGI,
        backtest=backtest,
        nearby_mandis=[],
    )
    assert advice["action"] == "SELL_NOW"
    assert advice["reason_code"] == "FLAT_MARKET_SELL"


def test_semi_perishable_onion_requires_stronger_upside_and_safe_floor() -> None:
    # Mild +3.5% rise over 10 days is not enough for semi-perishable onion (needs >= 5%)
    forecast = _make_forecast(start_price=2000.0, daily_step=7.0, days=14)
    backtest = {"prophet_beats_baselines": True, "models": {"prophet": {"mae": 60.0, "mape": 3.0}}}
    advice = generate_advice(
        current_price=2000.0,
        forecast=forecast,
        crop=SEMI_ONION,
        backtest=backtest,
        nearby_mandis=[],
    )
    assert advice["action"] == "SELL_NOW"
    assert advice["reason_code"] == "SEMI_PERISHABLE_SELL"
