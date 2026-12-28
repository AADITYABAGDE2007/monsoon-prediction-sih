import httpx
import time
from datetime import datetime
from typing import Dict, Any, Tuple

# Open-Meteo provides free ECMWF/GFS/IMD calibrated atmospheric data
OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"

# In-memory TTL cache: {(lat, lon): (timestamp, data)}
_WEATHER_CACHE: Dict[Tuple[float, float], Tuple[float, Dict[str, Any]]] = {}
_CACHE_TTL_SECONDS = 900  # 15 minutes


async def fetch_live_atmospheric_data(lat: float, lon: float) -> Dict[str, Any]:
    """
    Fetches real-time atmospheric variables + 15 past days + 16 forecast days
    from Open-Meteo for the given coordinates, with a 15-minute in-memory cache.
    """
    cache_key = (round(lat, 2), round(lon, 2))
    now = time.time()
    if cache_key in _WEATHER_CACHE:
        cached_ts, cached_data = _WEATHER_CACHE[cache_key]
        if now - cached_ts < _CACHE_TTL_SECONDS:
            return cached_data

    params = {
        "latitude": lat,
        "longitude": lon,
        "current": [
            "temperature_2m",
            "relative_humidity_2m",
            "precipitation",
            "surface_pressure",
            "wind_speed_10m",
            "wind_direction_10m",
        ],
        "daily": [
            "precipitation_sum",
            "precipitation_probability_max",
            "temperature_2m_max",
            "temperature_2m_min",
        ],
        "timezone": "Asia/Kolkata",
        "past_days": 15,
        "forecast_days": 16,
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(OPEN_METEO_URL, params=params)
            if resp.status_code == 200:
                data = resp.json()
                curr = data.get("current", {})
                daily = data.get("daily", {})

                times = daily.get("time", [])
                precip_sums = [float(x or 0.0) for x in daily.get("precipitation_sum", [])]
                precip_probs = [int(x or 0) for x in daily.get("precipitation_probability_max", [])]
                temp_maxs = [float(x or 0.0) for x in daily.get("temperature_2m_max", [])]
                temp_mins = [float(x or 0.0) for x in daily.get("temperature_2m_min", [])]

                # Split past 15 days vs future 16 days using today's IST date
                today_str = datetime.now().strftime("%Y-%m-%d")
                today_idx = 0
                for idx, t in enumerate(times):
                    if t >= today_str:
                        today_idx = idx
                        break

                past_precip = precip_sums[:today_idx]
                future_precip = precip_sums[today_idx:]
                future_probs = precip_probs[today_idx:]
                future_times = times[today_idx:]
                future_tmax = temp_maxs[today_idx:]
                future_tmin = temp_mins[today_idx:]

                rain_7d = sum(future_precip[:7])
                rain_14d = sum(future_precip[:14])

                result = {
                    "status": "success",
                    "source": "Open-Meteo (ECMWF/GFS Ensemble)",
                    "synced_at": datetime.now().strftime("%d %b %Y, %I:%M %p IST"),
                    "coordinates": {"lat": lat, "lon": lon},
                    "current": {
                        "temperature_c": curr.get("temperature_2m"),
                        "humidity_pct": curr.get("relative_humidity_2m"),
                        "current_rain_mm": curr.get("precipitation", 0.0),
                        "pressure_hpa": curr.get("surface_pressure"),
                        "wind_speed_kmh": curr.get("wind_speed_10m"),
                        "wind_dir_deg": curr.get("wind_direction_10m"),
                    },
                    "past_daily_precip": past_precip,
                    "future_daily": [
                        {
                            "date": future_times[i],
                            "rainfall_mm": future_precip[i] if i < len(future_precip) else 0.0,
                            "precip_prob_max": future_probs[i] if i < len(future_probs) else 0,
                            "max_temp": future_tmax[i] if i < len(future_tmax) else 30.0,
                            "min_temp": future_tmin[i] if i < len(future_tmin) else 20.0,
                        }
                        for i in range(len(future_times))
                    ],
                    "cumulative_forecast": {
                        "next_7d_rainfall_mm": round(rain_7d, 1),
                        "next_14d_rainfall_mm": round(rain_14d, 1),
                        "daily_trend": [
                            {
                                "date": future_times[i],
                                "rainfall_mm": future_precip[i] if i < len(future_precip) else 0.0,
                                "max_temp": future_tmax[i] if i < len(future_tmax) else 30.0,
                            }
                            for i in range(min(7, len(future_times)))
                        ],
                    },
                }
                _WEATHER_CACHE[cache_key] = (now, result)
                return result
    except Exception as e:
        print(f"Live weather fetch error: {e}")

    # Fallback if Open-Meteo is unreachable
    return {
        "status": "fallback",
        "source": "Climatological Fallback (Open-Meteo Unreachable)",
        "synced_at": datetime.now().strftime("%d %b %Y, %I:%M %p IST"),
        "coordinates": {"lat": lat, "lon": lon},
        "current": {
            "temperature_c": 28.5,
            "humidity_pct": 70,
            "current_rain_mm": 0.0,
            "pressure_hpa": 1008.2,
            "wind_speed_kmh": 12.0,
            "wind_dir_deg": 230,
        },
        "past_daily_precip": [0.0] * 15,
        "future_daily": [],
        "cumulative_forecast": {
            "next_7d_rainfall_mm": 0.0,
            "next_14d_rainfall_mm": 0.0,
            "daily_trend": [],
        },
    }
