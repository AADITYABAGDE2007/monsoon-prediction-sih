import httpx
import time
from collections import defaultdict
from datetime import datetime, timedelta
from typing import Dict, Any, Tuple, List

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
OPEN_METEO_ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"
MET_NO_URL = "https://api.met.no/weatherapi/locationforecast/2.0/compact"

USER_AGENT = "MonsoonMitra/2.0 (SIH26086; https://github.com/AADITYABAGDE2007/monsoon-prediction-sih)"

# In-memory TTL caches
_WEATHER_CACHE: Dict[Tuple[float, float], Tuple[float, Dict[str, Any]]] = {}
_CACHE_TTL_SECONDS = 900  # 15 minutes

_HISTORY_CACHE: Dict[Tuple[float, float], Tuple[float, Dict[str, Any]]] = {}
_HISTORY_TTL_SECONDS = 86400  # 24 hours


async def _fetch_from_open_meteo(lat: float, lon: float) -> Dict[str, Any] | None:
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
        async with httpx.AsyncClient(
            timeout=12.0,
            headers={"User-Agent": USER_AGENT},
        ) as client:
            resp = await client.get(OPEN_METEO_URL, params=params)
            if resp.status_code != 200:
                print(f"[weather_sync] Open-Meteo HTTP {resp.status_code}: {resp.text[:200]}")
                return None

            data = resp.json()
            curr = data.get("current", {})
            daily = data.get("daily", {})

            times = daily.get("time", [])
            precip_sums = [float(x or 0.0) for x in daily.get("precipitation_sum", [])]
            precip_probs = [int(x or 0) for x in daily.get("precipitation_probability_max", [])]
            temp_maxs = [float(x or 0.0) for x in daily.get("temperature_2m_max", [])]
            temp_mins = [float(x or 0.0) for x in daily.get("temperature_2m_min", [])]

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

            return {
                "status": "success",
                "source": "Open-Meteo (ECMWF/GFS Ensemble)",
                "synced_at": datetime.now().strftime("%d %b %Y, %I:%M %p IST"),
                "coordinates": {"lat": lat, "lon": lon},
                "current": {
                    "temperature_c": curr.get("temperature_2m"),
                    "humidity_pct": curr.get("relative_humidity_2m"),
                    "current_rain_mm": float(curr.get("precipitation") or 0.0),
                    "pressure_hpa": curr.get("surface_pressure"),
                    "wind_speed_kmh": curr.get("wind_speed_10m"),
                    "wind_dir_deg": curr.get("wind_direction_10m"),
                },
                "past_daily_precip": past_precip,
                "future_daily": [
                    {
                        "date": future_times[i],
                        "rainfall_mm": round(future_precip[i], 1) if i < len(future_precip) else 0.0,
                        "precip_prob_max": future_probs[i] if i < len(future_probs) else 0,
                        "max_temp": round(future_tmax[i], 1) if i < len(future_tmax) else 30.0,
                        "min_temp": round(future_tmin[i], 1) if i < len(future_tmin) else 20.0,
                    }
                    for i in range(len(future_times))
                ],
                "cumulative_forecast": {
                    "next_7d_rainfall_mm": round(sum(future_precip[:7]), 1),
                    "next_14d_rainfall_mm": round(sum(future_precip[:14]), 1),
                    "daily_trend": [
                        {
                            "date": future_times[i],
                            "rainfall_mm": round(future_precip[i], 1) if i < len(future_precip) else 0.0,
                            "max_temp": round(future_tmax[i], 1) if i < len(future_tmax) else 30.0,
                        }
                        for i in range(min(7, len(future_times)))
                    ],
                },
            }
    except Exception as e:
        print(f"[weather_sync] Open-Meteo error: {type(e).__name__}: {e}")
        return None


async def _fetch_from_met_no(lat: float, lon: float) -> Dict[str, Any] | None:
    """Secondary free global live forecast provider (Norwegian Meteorological Institute)."""
    try:
        async with httpx.AsyncClient(
            timeout=12.0,
            headers={"User-Agent": USER_AGENT},
        ) as client:
            resp = await client.get(
                MET_NO_URL,
                params={"lat": round(lat, 4), "lon": round(lon, 4)},
            )
            if resp.status_code != 200:
                print(f"[weather_sync] MET Norway HTTP {resp.status_code}: {resp.text[:200]}")
                return None

            data = resp.json()
            series = data.get("properties", {}).get("timeseries", [])
            if not series:
                return None

            # Current instant reading
            first = series[0].get("data", {})
            inst = first.get("instant", {}).get("details", {})
            curr_rain = float(
                first.get("next_1_hours", {}).get("details", {}).get("precipitation_amount")
                or first.get("next_6_hours", {}).get("details", {}).get("precipitation_amount")
                or 0.0
            )
            wind_ms = float(inst.get("wind_speed") or 0.0)

            # Aggregate timeseries into daily buckets in IST (+5:30)
            daily_rain: Dict[str, float] = defaultdict(float)
            daily_temps: Dict[str, List[float]] = defaultdict(list)
            seen_slots = set()

            for entry in series:
                t_iso = entry.get("time", "")
                try:
                    dt_utc = datetime.fromisoformat(t_iso.replace("Z", "+00:00"))
                    dt_ist = dt_utc + timedelta(hours=5, minutes=30)
                    day_key = dt_ist.strftime("%Y-%m-%d")
                except Exception:
                    continue

                d_obj = entry.get("data", {})
                temp = d_obj.get("instant", {}).get("details", {}).get("air_temperature")
                if temp is not None:
                    daily_temps[day_key].append(float(temp))

                # Avoid double-counting overlapping precipitation intervals
                if "next_1_hours" in d_obj:
                    slot = ("1h", t_iso)
                    if slot not in seen_slots:
                        seen_slots.add(slot)
                        daily_rain[day_key] += float(
                            d_obj["next_1_hours"].get("details", {}).get("precipitation_amount") or 0.0
                        )
                elif "next_6_hours" in d_obj:
                    slot = ("6h", t_iso)
                    if slot not in seen_slots:
                        seen_slots.add(slot)
                        daily_rain[day_key] += float(
                            d_obj["next_6_hours"].get("details", {}).get("precipitation_amount") or 0.0
                        )

            sorted_days = sorted(daily_temps.keys())[:10]
            future_daily = []
            for day_key in sorted_days:
                rain_mm = round(daily_rain.get(day_key, 0.0), 1)
                temps = daily_temps.get(day_key, [28.0])
                # Derive approximate precipitation chance from forecasted rainfall volume
                if rain_mm >= 10:
                    p_prob = 85
                elif rain_mm >= 4:
                    p_prob = 65
                elif rain_mm >= 1:
                    p_prob = 40
                elif rain_mm >= 0.2:
                    p_prob = 20
                else:
                    p_prob = 5
                future_daily.append({
                    "date": day_key,
                    "rainfall_mm": rain_mm,
                    "precip_prob_max": p_prob,
                    "max_temp": round(max(temps), 1),
                    "min_temp": round(min(temps), 1),
                })

            rain_7d = round(sum(d["rainfall_mm"] for d in future_daily[:7]), 1)
            rain_14d = round(sum(d["rainfall_mm"] for d in future_daily), 1)

            return {
                "status": "success",
                "source": "MET Norway (ECMWF Global Forecast)",
                "synced_at": datetime.now().strftime("%d %b %Y, %I:%M %p IST"),
                "coordinates": {"lat": lat, "lon": lon},
                "current": {
                    "temperature_c": round(float(inst.get("air_temperature") or 27.0), 1),
                    "humidity_pct": round(float(inst.get("relative_humidity") or 65.0)),
                    "current_rain_mm": round(curr_rain, 1),
                    "pressure_hpa": round(float(inst.get("air_pressure_at_sea_level") or 1010.0), 1),
                    "wind_speed_kmh": round(wind_ms * 3.6, 1),
                    "wind_dir_deg": round(float(inst.get("wind_from_direction") or 180.0)),
                },
                "past_daily_precip": [0.0] * 15,
                "future_daily": future_daily,
                "cumulative_forecast": {
                    "next_7d_rainfall_mm": rain_7d,
                    "next_14d_rainfall_mm": rain_14d,
                    "daily_trend": [
                        {
                            "date": d["date"],
                            "rainfall_mm": d["rainfall_mm"],
                            "max_temp": d["max_temp"],
                        }
                        for d in future_daily[:7]
                    ],
                },
            }
    except Exception as e:
        print(f"[weather_sync] MET Norway error: {type(e).__name__}: {e}")
        return None


async def fetch_live_atmospheric_data(lat: float, lon: float) -> Dict[str, Any]:
    """
    Fetches real-time atmospheric data + forecast with multi-provider resilience:
    1. Open-Meteo (ECMWF/GFS with 15-day history + 16-day forecast)
    2. MET Norway locationforecast (ECMWF global, reliable on cloud IPs)
    3. Honest fallback if both upstream APIs are unreachable
    """
    cache_key = (round(lat, 2), round(lon, 2))
    now = time.time()
    if cache_key in _WEATHER_CACHE:
        cached_ts, cached_data = _WEATHER_CACHE[cache_key]
        if now - cached_ts < _CACHE_TTL_SECONDS:
            return cached_data

    result = await _fetch_from_open_meteo(lat, lon)
    if result is None:
        result = await _fetch_from_met_no(lat, lon)

    if result is not None:
        _WEATHER_CACHE[cache_key] = (now, result)
        return result

    return {
        "status": "fallback",
        "source": "Offline Baseline (Live Weather APIs Unreachable)",
        "synced_at": datetime.now().strftime("%d %b %Y, %I:%M %p IST"),
        "coordinates": {"lat": lat, "lon": lon},
        "current": {
            "temperature_c": None,
            "humidity_pct": None,
            "current_rain_mm": 0.0,
            "pressure_hpa": None,
            "wind_speed_kmh": None,
            "wind_dir_deg": None,
        },
        "past_daily_precip": [0.0] * 15,
        "future_daily": [],
        "cumulative_forecast": {
            "next_7d_rainfall_mm": 0.0,
            "next_14d_rainfall_mm": 0.0,
            "daily_trend": [],
        },
    }


async def fetch_historical_monsoon(lat: float, lon: float) -> Dict[str, Any] | None:
    """
    Fetches 10 years (2016-2025) of real JJAS (June-September) daily precipitation
    from Open-Meteo Historical Archive API (ERA5 reanalysis) for the exact coordinates.
    """
    cache_key = (round(lat, 2), round(lon, 2))
    now = time.time()
    if cache_key in _HISTORY_CACHE:
        cached_ts, cached_data = _HISTORY_CACHE[cache_key]
        if now - cached_ts < _HISTORY_TTL_SECONDS:
            return cached_data

    params = {
        "latitude": lat,
        "longitude": lon,
        "start_date": "2016-06-01",
        "end_date": "2025-09-30",
        "daily": "precipitation_sum",
        "timezone": "Asia/Kolkata",
    }
    try:
        async with httpx.AsyncClient(
            timeout=20.0,
            headers={"User-Agent": USER_AGENT},
        ) as client:
            resp = await client.get(OPEN_METEO_ARCHIVE_URL, params=params)
            if resp.status_code != 200:
                print(f"[weather_sync] Archive HTTP {resp.status_code}")
                return None

            data = resp.json()
            daily = data.get("daily", {})
            times = daily.get("time", [])
            precips = daily.get("precipitation_sum", [])

            by_year: Dict[int, List[Tuple[str, float]]] = defaultdict(list)
            for t, p in zip(times, precips):
                dt = datetime.strptime(t, "%Y-%m-%d")
                if 6 <= dt.month <= 9:
                    by_year[dt.year].append((t, float(p or 0.0)))

            if not by_year:
                return None

            totals = {yr: round(sum(p for _, p in rows), 1) for yr, rows in sorted(by_year.items())}
            avg_rain = round(sum(totals.values()) / len(totals), 1)

            annual_series = []
            onset_days = []
            break_counts = []

            for yr, rows in sorted(by_year.items()):
                total_mm = totals[yr]
                anomaly_pct = round(((total_mm - avg_rain) / max(1.0, avg_rain)) * 100, 1)

                # Define onset proxy: first day with >= 2.5mm and 3-day rolling >= 10mm
                onset_str = "Not detected"
                for i in range(len(rows) - 2):
                    if rows[i][1] >= 2.5 and (rows[i][1] + rows[i + 1][1] + rows[i + 2][1]) >= 10.0:
                        dt_on = datetime.strptime(rows[i][0], "%Y-%m-%d")
                        onset_str = dt_on.strftime("%d %b")
                        onset_days.append(dt_on.timetuple().tm_yday)
                        break

                # Count monsoon break spells: runs of >= 5 consecutive dry days (< 2.5mm)
                breaks = 0
                dry_run = 0
                for _, p_val in rows:
                    if p_val < 2.5:
                        dry_run += 1
                    else:
                        if dry_run >= 5:
                            breaks += 1
                        dry_run = 0
                if dry_run >= 5:
                    breaks += 1
                break_counts.append(breaks)

                annual_series.append({
                    "year": yr,
                    "rainfall": total_mm,
                    "anomaly": anomaly_pct,
                    "onset_date": onset_str,
                    "breaks": breaks,
                })

            wettest = max(annual_series, key=lambda x: x["rainfall"])
            driest = min(annual_series, key=lambda x: x["rainfall"])
            avg_onset = (
                (datetime(2025, 1, 1) + timedelta(days=round(sum(onset_days) / len(onset_days)) - 1)).strftime("%d %b")
                if onset_days
                else "N/A"
            )

            result = {
                "kpis": {
                    "avg_monsoon_rainfall": avg_rain,
                    "avg_onset_date": avg_onset,
                    "avg_break_periods": round(sum(break_counts) / len(break_counts), 1),
                    "wettest_year": wettest["year"],
                    "wettest_anomaly": wettest["anomaly"],
                    "wettest_rainfall": wettest["rainfall"],
                    "driest_year": driest["year"],
                    "driest_anomaly": driest["anomaly"],
                    "driest_rainfall": driest["rainfall"],
                },
                "annual_series": annual_series,
                "label": "Real ERA5 historical monsoon reanalysis (June–September, 2016–2025) via Open-Meteo Archive API for this block's exact coordinates.",
                "source": "Open-Meteo ERA5 Reanalysis Archive",
            }
            _HISTORY_CACHE[cache_key] = (now, result)
            return result
    except Exception as e:
        print(f"[weather_sync] Archive error: {type(e).__name__}: {e}")
        return None
