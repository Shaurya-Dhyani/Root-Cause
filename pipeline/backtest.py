"""Rolling-origin backtest comparing Naive Persistence, 7-Day MA, and Prophet."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

import numpy as np
import pandas as pd

from forecast import fit_and_forecast_series


def compute_mae_mape(y_true: np.ndarray, y_pred: np.ndarray) -> tuple[float, float]:
    """Compute Mean Absolute Error and Mean Absolute Percentage Error (%)."""
    if len(y_true) == 0:
        return 0.0, 0.0
    abs_err = np.abs(y_true - y_pred)
    mae = float(np.mean(abs_err))
    safe_true = np.where(y_true == 0, np.nan, y_true)
    mape = float(np.nanmean(abs_err / safe_true) * 100.0)
    return round(mae, 2), round(mape, 2)


def backtest_series(
    series_df: pd.DataFrame,
    horizon_days: int = 14,
    fold_offsets_days: tuple[int, ...] = (56, 35, 14),
    min_price_floor: float = 100.0,
) -> dict[str, Any]:
    """Run rolling-origin backtest across multiple cutoffs for one crop-mandi series."""
    df = series_df[["ds", "modal_price"]].dropna().sort_values("ds").reset_index(drop=True)
    max_date = df["ds"].max()

    y_true_all: list[float] = []
    naive_all: list[float] = []
    ma7_all: list[float] = []
    prophet_all: list[float] = []
    folds_evaluated = 0

    for offset in fold_offsets_days:
        cutoff = max_date - timedelta(days=offset)
        horizon_end = cutoff + timedelta(days=horizon_days)

        train_df = df[df["ds"] <= cutoff]
        test_df = df[(df["ds"] > cutoff) & (df["ds"] <= horizon_end)]

        if len(train_df) < 90 or test_df.empty:
            continue

        last_price = float(train_df.iloc[-1]["modal_price"])
        ma7_price = float(train_df.tail(7)["modal_price"].mean())

        forecast_records, _ = fit_and_forecast_series(
            train_df,
            horizon_days=horizon_days,
            min_price_floor=min_price_floor,
        )
        pred_by_date = {item["date"]: float(item["yhat"]) for item in forecast_records}

        matched_this_fold = False
        for _, row in test_df.iterrows():
            date_str = pd.Timestamp(row["ds"]).strftime("%Y-%m-%d")
            if date_str not in pred_by_date:
                continue
            y_true_all.append(float(row["modal_price"]))
            naive_all.append(last_price)
            ma7_all.append(ma7_price)
            prophet_all.append(pred_by_date[date_str])
            matched_this_fold = True

        if matched_this_fold:
            folds_evaluated += 1

    if not y_true_all:
        return {
            "folds_evaluated": 0,
            "horizon_days": horizon_days,
            "points_evaluated": 0,
            "models": {
                "naive": {"mae": 0.0, "mape": 0.0},
                "ma7": {"mae": 0.0, "mape": 0.0},
                "prophet": {"mae": 0.0, "mape": 0.0},
            },
            "prophet_beats_baselines": False,
        }

    y_true_arr = np.array(y_true_all, dtype=float)
    naive_mae, naive_mape = compute_mae_mape(y_true_arr, np.array(naive_all, dtype=float))
    ma7_mae, ma7_mape = compute_mae_mape(y_true_arr, np.array(ma7_all, dtype=float))
    prophet_mae, prophet_mape = compute_mae_mape(y_true_arr, np.array(prophet_all, dtype=float))

    best_baseline_mae = min(naive_mae, ma7_mae)
    best_baseline_mape = min(naive_mape, ma7_mape)
    prophet_beats_baselines = (prophet_mae < best_baseline_mae) and (
        prophet_mape < best_baseline_mape
    )

    return {
        "folds_evaluated": folds_evaluated,
        "horizon_days": horizon_days,
        "points_evaluated": len(y_true_all),
        "models": {
            "naive": {"mae": naive_mae, "mape": naive_mape},
            "ma7": {"mae": ma7_mae, "mape": ma7_mape},
            "prophet": {"mae": prophet_mae, "mape": prophet_mape},
        },
        "best_baseline_mae": best_baseline_mae,
        "best_baseline_mape": best_baseline_mape,
        "prophet_beats_baselines": prophet_beats_baselines,
    }
