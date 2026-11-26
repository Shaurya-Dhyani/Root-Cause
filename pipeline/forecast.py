"""Prophet time-series forecasting per crop-mandi pair."""

from __future__ import annotations

import logging
from typing import Any

import pandas as pd
from prophet import Prophet

# Silence verbose cmdstanpy/prophet info logs during batch runs
logging.getLogger("cmdstanpy").setLevel(logging.WARNING)
logging.getLogger("prophet").setLevel(logging.WARNING)


def fit_and_forecast_series(
    series_df: pd.DataFrame,
    horizon_days: int = 28,
    min_price_floor: float = 100.0,
) -> tuple[list[dict[str, Any]], pd.DataFrame]:
    """Fit Meta Prophet on a cleaned (ds, modal_price) series and predict future days.

    Args:
        series_df: DataFrame with columns ['ds', 'modal_price'] sorted ascending by ds.
        horizon_days: Number of days to forecast beyond the last observed date.
        min_price_floor: Lower clamp so confidence intervals remain realistic non-negative prices.

    Returns:
        Tuple of (forecast_records list, raw prophet future forecast DataFrame).
    """
    train_df = (
        series_df[["ds", "modal_price"]]
        .rename(columns={"modal_price": "y"})
        .dropna()
        .sort_values("ds")
        .reset_index(drop=True)
    )
    if len(train_df) < 14:
        raise ValueError(f"Insufficient history for Prophet ({len(train_df)} rows)")

    span_days = int((train_df["ds"].max() - train_df["ds"].min()).days)
    use_yearly = span_days >= 365

    model = Prophet(
        daily_seasonality=False,
        weekly_seasonality=True,
        yearly_seasonality=use_yearly,
        interval_width=0.80,
        changepoint_prior_scale=0.05,
        seasonality_mode="multiplicative",
    )
    model.fit(train_df)

    last_obs_date = train_df["ds"].max()
    future = model.make_future_dataframe(periods=horizon_days, freq="D", include_history=False)
    forecast_df = model.predict(future)

    # Keep strictly future dates and clamp predictions to sensible positive price bounds
    forecast_df = forecast_df[forecast_df["ds"] > last_obs_date].copy()
    results: list[dict[str, Any]] = []
    for _, row in forecast_df.iterrows():
        yhat = max(min_price_floor, float(row["yhat"]))
        yhat_lower = max(min_price_floor, min(yhat, float(row["yhat_lower"])))
        yhat_upper = max(yhat, float(row["yhat_upper"]))
        results.append(
            {
                "date": pd.Timestamp(row["ds"]).strftime("%Y-%m-%d"),
                "yhat": round(yhat, 2),
                "yhat_lower": round(yhat_lower, 2),
                "yhat_upper": round(yhat_upper, 2),
            }
        )

    return results, forecast_df
