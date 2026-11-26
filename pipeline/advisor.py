"""Deterministic, explainable advisory rule engine (zero LLM usage)."""

from __future__ import annotations

from typing import Any

RISE_WAIT_THRESHOLD_PCT = 3.0
SEMI_PERISHABLE_WAIT_THRESHOLD_PCT = 5.0
STRONG_MOVE_THRESHOLD_PCT = 6.0
DROP_SELL_THRESHOLD_PCT = -2.0
WIDE_BAND_PCT = 20.0
HIGH_MAPE_THRESHOLD = 12.0


def _score_to_confidence(score: int) -> str:
    if score >= 2:
        return "High"
    if score == 1:
        return "Medium"
    return "Low"


def generate_advice(
    current_price: float,
    forecast: list[dict[str, Any]],
    crop: dict[str, Any],
    backtest: dict[str, Any],
    nearby_mandis: list[dict[str, Any]],
) -> dict[str, Any]:
    """Produce a deterministic SELL_NOW or WAIT recommendation with confidence and reason code."""
    if current_price <= 0:
        raise ValueError("current_price must be positive")

    perishability = str(crop.get("perishability", "storable")).lower()
    max_hold_days = int(crop.get("max_hold_days", 14))
    configured_horizon = int(crop.get("forecast_horizon_days", 21))
    effective_horizon = min(max_hold_days, configured_horizon, len(forecast)) if forecast else 0

    better_mandis = [m for m in nearby_mandis if m.get("is_better")]
    better_nearby = better_mandis[0] if better_mandis else None

    if effective_horizon == 0:
        return {
            "action": "SELL_NOW",
            "confidence": "Low",
            "reason_code": "INSUFFICIENT_FORECAST",
            "horizon_days": 0,
            "expected_change_pct": 0.0,
            "peak_price": current_price,
            "peak_date": None,
            "confidence_downgraded_by_backtest": True,
            "better_nearby_mandi": better_nearby,
        }

    window = forecast[:effective_horizon]
    peak_point = max(window, key=lambda pt: float(pt["yhat"]))
    end_point = window[-1]

    peak_price = float(peak_point["yhat"])
    end_price = float(end_point["yhat"])
    peak_change_pct = round(((peak_price - current_price) / current_price) * 100.0, 2)
    end_change_pct = round(((end_price - current_price) / current_price) * 100.0, 2)

    band_width_pct = (
        ((float(peak_point["yhat_upper"]) - float(peak_point["yhat_lower"])) / peak_price) * 100.0
        if peak_price > 0
        else 100.0
    )

    # 1. Determine action and reason_code deterministically
    if perishability == "perishable":
        action = "SELL_NOW"
        reason_code = "PERISHABLE_HOLD_RISKY"
        expected_change_pct = end_change_pct
        base_score = 2
    elif perishability == "semi_perishable":
        if (
            peak_change_pct >= SEMI_PERISHABLE_WAIT_THRESHOLD_PCT
            and end_change_pct >= 0.0
            and float(peak_point["yhat_lower"]) >= current_price * 0.98
        ):
            action = "WAIT"
            reason_code = "PRICE_EXPECTED_TO_RISE"
            expected_change_pct = peak_change_pct
            base_score = 2 if peak_change_pct >= STRONG_MOVE_THRESHOLD_PCT else 1
        elif end_change_pct <= DROP_SELL_THRESHOLD_PCT:
            action = "SELL_NOW"
            reason_code = "PRICE_EXPECTED_TO_DROP"
            expected_change_pct = end_change_pct
            base_score = 2 if abs(end_change_pct) >= STRONG_MOVE_THRESHOLD_PCT else 1
        else:
            action = "SELL_NOW"
            reason_code = "SEMI_PERISHABLE_SELL"
            expected_change_pct = end_change_pct
            base_score = 1
    else:  # storable (e.g., ragi, wheat, coconut)
        if peak_change_pct >= RISE_WAIT_THRESHOLD_PCT and end_change_pct >= 0.0:
            action = "WAIT"
            reason_code = "PRICE_EXPECTED_TO_RISE"
            expected_change_pct = peak_change_pct
            base_score = 2 if peak_change_pct >= STRONG_MOVE_THRESHOLD_PCT else 1
        elif end_change_pct <= DROP_SELL_THRESHOLD_PCT:
            action = "SELL_NOW"
            reason_code = "PRICE_EXPECTED_TO_DROP"
            expected_change_pct = end_change_pct
            base_score = 2 if abs(end_change_pct) >= STRONG_MOVE_THRESHOLD_PCT else 1
        else:
            action = "SELL_NOW"
            reason_code = "FLAT_MARKET_SELL"
            expected_change_pct = end_change_pct
            base_score = 1

    # 2. Calibrate confidence honestly with backtest & forecast interval width
    prophet_beats = bool(backtest.get("prophet_beats_baselines", False))
    prophet_mape = float(
        backtest.get("models", {}).get("prophet", {}).get("mape", 99.0)
    )
    downgraded = False

    score = base_score
    if not prophet_beats:
        score -= 1
        downgraded = True
    if prophet_mape > HIGH_MAPE_THRESHOLD:
        score -= 1
    if band_width_pct > WIDE_BAND_PCT:
        score -= 1

    confidence = _score_to_confidence(max(0, min(2, score)))

    return {
        "action": action,
        "confidence": confidence,
        "reason_code": reason_code,
        "horizon_days": effective_horizon,
        "expected_change_pct": expected_change_pct,
        "peak_price": round(peak_price, 2),
        "peak_date": peak_point["date"],
        "confidence_downgraded_by_backtest": downgraded,
        "better_nearby_mandi": better_nearby,
    }
