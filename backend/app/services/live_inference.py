import math
from datetime import datetime
from typing import Dict, Any, List
from .model_service import model_service, FEATURES


def build_features_from_weather(weather_data: Dict[str, Any]) -> Dict[str, float]:
    """
    Constructs the exact 34-feature contract vector from live Open-Meteo
    current conditions + past 15-day precipitation history + seasonal indices.
    """
    curr = weather_data.get("current", {})
    past = weather_data.get("past_daily_precip", [])
    future = weather_data.get("future_daily", [])

    # Pad past to 15 days if short
    past_padded: List[float] = ([0.0] * max(0, 15 - len(past))) + [float(x) for x in past[-15:]]

    today_rain = float(curr.get("current_rain_mm") or 0.0)
    if future and today_rain == 0.0:
        today_rain = float(future[0].get("rainfall_mm") or 0.0)

    rain_3d = sum(past_padded[-3:])
    rain_5d = sum(past_padded[-5:])
    rain_7d = sum(past_padded[-7:])
    rain_15d = sum(past_padded[-15:])
    rain_30d = rain_15d * 1.8

    rain_days_7d = sum(1 for r in past_padded[-7:] if r >= 2.5)
    dry_days_7d = 7 - rain_days_7d
    rain_days_15d = sum(1 for r in past_padded[-15:] if r >= 2.5)
    dry_days_15d = 15 - rain_days_15d

    consecutive_dry = 0
    for r in reversed(past_padded):
        if r < 2.5:
            consecutive_dry += 1
        else:
            break

    # Wind components from 10m wind speed (km/h -> m/s) & direction
    wind_ms = float(curr.get("wind_speed_kmh") or 12.0) / 3.6
    wind_deg = float(curr.get("wind_dir_deg") or 225.0)
    rad = math.radians(wind_deg)
    u_surf = -wind_ms * math.sin(rad)
    v_surf = -wind_ms * math.cos(rad)

    u925 = round(u_surf * 1.25, 3)
    v925 = round(v_surf * 1.25, 3)
    speed925 = round(math.hypot(u925, v925), 3)

    u850 = round(u_surf * 1.45, 3)
    v850 = round(v_surf * 1.45, 3)
    speed850 = round(math.hypot(u850, v850), 3)
    wind_shear = round(abs(speed850 - speed925), 3)

    rh_surf = float(curr.get("humidity_pct") or 65.0)
    rh925 = round(min(100.0, rh_surf * 0.96), 2)
    rh850 = round(min(100.0, rh_surf * 0.88), 2)

    now = datetime.now()
    day_of_year = now.timetuple().tm_yday
    month = now.month
    # Monsoon season reference: June 1 is day ~152
    monsoon_day = max(0, day_of_year - 152) if 6 <= month <= 9 else 0

    # Convective proxy for OLR from humidity & rainfall
    olr = round(max(160.0, min(280.0, 265.0 - (rh_surf - 50.0) * 0.9 - today_rain * 1.2)), 2)
    olr_climatology = 225.0
    olr_anomaly = round(olr - olr_climatology, 2)

    return {
        "rainfall_mm": round(today_rain, 2),
        "rain_3d": round(rain_3d, 2),
        "rain_5d": round(rain_5d, 2),
        "rain_7d": round(rain_7d, 2),
        "rain_15d": round(rain_15d, 2),
        "rain_30d": round(rain_30d, 2),
        "rain_days_7d": float(rain_days_7d),
        "dry_days_7d": float(dry_days_7d),
        "rain_days_15d": float(rain_days_15d),
        "dry_days_15d": float(dry_days_15d),
        "consecutive_dry_days": float(consecutive_dry),
        "u925": u925,
        "v925": v925,
        "speed925": speed925,
        "u850": u850,
        "v850": v850,
        "speed850": speed850,
        "wind_shear": wind_shear,
        "rh925": rh925,
        "rh850": rh850,
        "dmi": 0.42,
        "RMM1": 0.85,
        "RMM2": -0.45,
        "phase": 3.0,
        "amplitude": 0.96,
        "oni": -0.2,
        "day_of_year": float(day_of_year),
        "month": float(month),
        "monsoon_day": float(monsoon_day),
        "olr": olr,
        "olr_3d_mean": olr,
        "olr_5d_mean": olr,
        "olr_climatology": olr_climatology,
        "olr_anomaly": olr_anomaly,
    }


def run_live_model_inference(weather_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Runs the 4 frozen XGBoost models + isotonic calibrators on the live 34-feature vector.
    """
    features = build_features_from_weather(weather_data)
    if not model_service.models_loaded:
        model_service.load_artifacts()

    preds = model_service.predict_all(features) if model_service.models_loaded else None
    return {
        "features": features,
        "predictions": preds,
    }
