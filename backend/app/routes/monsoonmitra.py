from datetime import datetime, timedelta, timezone
import json
import math
import os
from typing import Optional, Dict, Any, List, Tuple

from fastapi import APIRouter, Query, Body, Depends
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import User
from ..security import get_current_user, get_optional_user, record_audit_log
from ..services.weather_sync import fetch_live_atmospheric_data, fetch_historical_monsoon
from ..services.live_inference import run_live_model_inference
from ..services.advisory_engine import generate_crop_advisory
from ..services.notification_service import sync_block_notifications, acknowledge_notification
from ..services.geocoding import geocode_india, reverse_geocode_india, make_geo_block_id

router = APIRouter()

BASE_DIR = os.path.dirname(os.path.dirname(__file__))
CLEAN_LOC_PATH = os.path.join(BASE_DIR, "clean_locations.json")
MAP_SNAPSHOTS_PATH = os.path.join(BASE_DIR, "map_snapshots.json")

with open(CLEAN_LOC_PATH, "r", encoding="utf-8") as f:
    LOCATIONS: List[Dict[str, Any]] = json.load(f)

LOC_BY_ID = {str(item["id"]): item for item in LOCATIONS}
STATES_LIST = sorted(list(set(item["state"] for item in LOCATIONS)))
DEFAULT_LOC = LOCATIONS[0]

MAP_SNAPSHOTS: Dict[str, Dict[str, Any]] = {}
if os.path.exists(MAP_SNAPSHOTS_PATH):
    with open(MAP_SNAPSHOTS_PATH, "r", encoding="utf-8") as f:
        MAP_SNAPSHOTS = json.load(f)

SNAPSHOT_LABELS = {
    "2025-06-21": "Onset Peak (21 Jun 2025)",
    "2025-06-27": "Break / Dry-Spell Peak (27 Jun 2025)",
    "2025-09-30": "Monsoon Retreat (30 Sep 2025)",
}


def _find_nearest_static_loc(lat: float, lon: float) -> Tuple[Dict[str, Any], float]:
    nearest = min(
        LOCATIONS,
        key=lambda item: _haversine_km(lat, lon, float(item["lat"]), float(item["lon"])),
    )
    return nearest, _haversine_km(lat, lon, float(nearest["lat"]), float(nearest["lon"]))


def resolve_location(
    location_id: Optional[str] = None,
    lat: Optional[float] = None,
    lon: Optional[float] = None,
    name: Optional[str] = None,
    block: Optional[str] = None,
    district: Optional[str] = None,
    state: Optional[str] = None,
) -> Dict[str, Any]:
    if lat is not None and lon is not None and -90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0:
        lat_r = round(float(lat), 5)
        lon_r = round(float(lon), 5)
        nearest, _ = _find_nearest_static_loc(lat_r, lon_r)
        clean_panchayat = (name or "").strip()[:120] or (block or "").strip()[:120] or nearest["panchayat"]
        clean_block = (block or "").strip()[:120] or clean_panchayat
        clean_district = (district or "").strip()[:120] or nearest["district"]
        clean_state = (state or "").strip()[:120] or nearest["state"]
        return {
            "id": 0,
            "state": clean_state,
            "district": clean_district,
            "block": clean_block,
            "panchayat": clean_panchayat,
            "block_id": make_geo_block_id(lat_r, lon_r),
            "lat": lat_r,
            "lon": lon_r,
            "is_exact": True,
        }
    if location_id and location_id in LOC_BY_ID:
        return LOC_BY_ID[location_id]
    return DEFAULT_LOC


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _longest_dry_run(future_daily: List[Dict[str, Any]], threshold_mm: float = 2.5) -> int:
    longest = 0
    curr_run = 0
    for d in future_daily:
        if float(d.get("rainfall_mm") or 0.0) < threshold_mm:
            curr_run += 1
            if curr_run > longest:
                longest = curr_run
        else:
            curr_run = 0
    return longest


def _compute_metrics(weather_data: Dict[str, Any], inference: Dict[str, Any]) -> Dict[str, Any]:
    preds = inference.get("predictions")
    features = inference.get("features", {})
    curr = weather_data.get("current", {})
    future = weather_data.get("future_daily", [])
    cum = weather_data.get("cumulative_forecast", {})
    live_ok = weather_data.get("status") == "success"

    rain_4d_fc = round(sum(float(d.get("rainfall_mm") or 0.0) for d in future[:4]), 1)
    rain_7d_fc = round(float(cum.get("next_7d_rainfall_mm") or 0.0), 1)
    rain_14d_fc = round(float(cum.get("next_14d_rainfall_mm") or 0.0), 1)
    current_rainfall = round(float(curr.get("current_rain_mm") or 0.0), 1)

    if preds and live_ok:
        onset_prob = int(round(preds["onset_7d"]["calibrated_score"] * 100))
        onset_14_prob = int(round(preds["onset_14d"]["calibrated_score"] * 100))
        break_prob = int(round(preds["break_7d"]["calibrated_score"] * 100))
        break_14_prob = int(round(preds["break_14d"]["calibrated_score"] * 100))
        data_availability = "live"
    elif preds:
        onset_prob = int(round(preds["onset_7d"]["calibrated_score"] * 100))
        onset_14_prob = int(round(preds["onset_14d"]["calibrated_score"] * 100))
        break_prob = int(round(preds["break_7d"]["calibrated_score"] * 100))
        break_14_prob = int(round(preds["break_14d"]["calibrated_score"] * 100))
        data_availability = "unavailable"
    else:
        onset_prob = 0
        onset_14_prob = 0
        break_prob = 0
        break_14_prob = 0
        data_availability = "unavailable"

    max_daily_rain = max([float(d.get("rainfall_mm") or 0.0) for d in future[:7]], default=0.0)
    max_precip_prob = max([int(d.get("precip_prob_max") or 0) for d in future[:7]], default=0)
    heavy_rain_risk = (
        int(min(95, max(5, round(max_precip_prob * 0.7 + min(30, max_daily_rain * 0.8)))))
        if live_ok
        else 0
    )

    max_temp_7d = max(
        [float(d.get("max_temp")) for d in future[:7] if d.get("max_temp") is not None],
        default=None,
    )
    min_temp_7d = min(
        [float(d.get("min_temp")) for d in future[:7] if d.get("min_temp") is not None],
        default=None,
    )

    # Next 4-day onset outlook proxy (explicitly marked as forecast-derived, NOT a trained onset_4d model)
    rainy_days_4d = sum(1 for d in future[:4] if float(d.get("rainfall_mm") or 0.0) >= 2.5)
    onset_4d_proxy_pct = (
        int(min(95, max(0, round(rain_4d_fc * 3.0 + rainy_days_4d * 10))))
        if live_ok
        else None
    )

    month = datetime.now().month
    is_monsoon_season = 6 <= month <= 9
    seasonal_7d_normal = 45.0 if is_monsoon_season else 8.0
    seasonal_14d_normal = 90.0 if is_monsoon_season else 16.0
    rainfall_anomaly = (
        int(round(((rain_7d_fc - seasonal_7d_normal) / max(1.0, seasonal_7d_normal)) * 100))
        if live_ok
        else 0
    )
    deficit_7d_mm = round(max(0.0, seasonal_7d_normal - rain_7d_fc), 1)
    deficit_14d_mm = round(max(0.0, seasonal_14d_normal - rain_14d_fc), 1)
    expected_dry_days = _longest_dry_run(future[:14]) if future else 0

    calibration_note = (
        "Based on local rainfall and atmospheric forecasts."
        if live_ok
        else "Live weather feed is temporarily unavailable."
    )

    return {
        "rain_4d_fc": rain_4d_fc,
        "rain_7d_fc": rain_7d_fc,
        "rain_14d_fc": rain_14d_fc,
        "current_rainfall": current_rainfall,
        "onset_4d_proxy_pct": onset_4d_proxy_pct,
        "onset_prob": onset_prob,
        "onset_14_prob": onset_14_prob,
        "break_prob": break_prob,
        "break_14_prob": break_14_prob,
        "heavy_rain_risk": heavy_rain_risk,
        "max_daily_rain": round(max_daily_rain, 1),
        "max_precip_prob": max_precip_prob,
        "max_temp_7d": round(max_temp_7d, 1) if max_temp_7d is not None else None,
        "min_temp_7d": round(min_temp_7d, 1) if min_temp_7d is not None else None,
        "consecutive_dry_days": int(features.get("consecutive_dry_days", 0)),
        "expected_dry_days_14d": expected_dry_days,
        "deficit_7d_mm": deficit_7d_mm,
        "deficit_14d_mm": deficit_14d_mm,
        "seasonal_7d_normal": seasonal_7d_normal,
        "seasonal_14d_normal": seasonal_14d_normal,
        "rainfall_anomaly": rainfall_anomaly,
        "is_monsoon_season": is_monsoon_season,
        "data_availability": data_availability,
        "uncertainty": {
            "calibration_method": "isotonic_regression (2022 hold-out)",
            "calibration_status": "MONITORED" if live_ok else "UNAVAILABLE",
            "note": calibration_note,
            "brier_2024": {"onset_7d": 0.0343, "onset_14d": 0.0602, "break_7d": 0.0082, "break_14d": 0.0182},
        },
        "model_outputs": preds,
    }


def _build_dynamic_alerts(
    loc: Dict[str, Any],
    weather_data: Dict[str, Any],
    m: Dict[str, Any],
) -> List[Dict[str, Any]]:
    if m["data_availability"] == "unavailable":
        return []

    rain_7d = m["rain_7d_fc"]
    heavy_rain_risk = m["heavy_rain_risk"]
    break_prob = m["break_prob"]
    onset_prob = m["onset_prob"]
    max_temp = m["max_temp_7d"]
    min_temp = m["min_temp_7d"]

    curr = weather_data.get("current", {})
    temp_c = curr.get("temperature_c")
    humidity = curr.get("humidity_pct")
    synced_at = weather_data.get("synced_at", "Just now")
    loc_key = str(loc["id"]) if loc.get("id") else str(loc.get("block_id", "custom"))
    alerts_list: List[Dict[str, Any]] = []

    if heavy_rain_risk >= 60 or rain_7d >= 50:
        alerts_list.append({
            "id": f"ALT-RAIN-{loc_key}",
            "category": "heavy_rain",
            "severity": "HIGH",
            "type": "Heavy Rainfall Warning",
            "type_hi": "भारी वर्षा चेतावनी",
            "location": f"{loc['block']} Block, {loc['district']}",
            "time": synced_at,
            "message_en": f"Heavy rainfall risk is {heavy_rain_risk}% ({rain_7d} mm expected in 7 days).",
            "message_hi": f"अगले 7 दिनों में भारी वर्षा का जोखिम {heavy_rain_risk}% ({rain_7d} मिमी) है।",
            "description_en": f"Forecast projects {rain_7d} mm over 7 days in {loc['block']} (peak day {m['max_daily_rain']} mm).",
            "description_hi": f"पूर्वानुमान के अनुसार {loc['block']} में अगले 7 दिनों में {rain_7d} मिमी वर्षा (अधिकतम {m['max_daily_rain']} मिमी/दिन) संभावित है।",
            "recommended_en": "Hold irrigation immediately. Clear drainage channels and postpone fertilizer or pesticide spraying.",
            "recommended_hi": "तुरंत सिंचाई रोकें। खेतों की जल निकासी नालियां साफ रखें और खाद या कीटनाशक छिड़काव टालें।",
            "status": "Active",
        })

    if max_temp is not None and max_temp >= 38:
        alerts_list.append({
            "id": f"ALT-HEAT-{loc_key}",
            "category": "thermal",
            "severity": "HIGH" if max_temp >= 41 else "MODERATE",
            "type": "Heatwave Caution",
            "type_hi": "लू / उच्च तापमान चेतावनी",
            "location": f"{loc['block']} Block, {loc['district']}",
            "time": synced_at,
            "message_en": f"Daytime max temperature reaches {max_temp}°C within 7 days.",
            "message_hi": f"अगले 7 दिनों में अधिकतम तापमान {max_temp}°C तक पहुंच सकता है।",
            "description_en": f"Elevated heat ({max_temp}°C) raises soil evaporation and crop stress in {loc['block']}.",
            "description_hi": f"तेज गर्मी ({max_temp}°C) से मिट्टी की नमी जल्दी उड़ेगी।",
            "recommended_en": "Maintain mulch cover and irrigate strictly after 5 PM.",
            "recommended_hi": "मल्चिंग बनाए रखें और शाम 5 बजे के बाद ही सिंचाई करें।",
            "status": "Active",
        })

    if min_temp is not None and min_temp <= 6:
        alerts_list.append({
            "id": f"ALT-FROST-{loc_key}",
            "category": "thermal",
            "severity": "HIGH" if min_temp <= 4 else "MODERATE",
            "type": "Cold Wave / Frost Caution",
            "type_hi": "पाला / शीतलहर चेतावनी",
            "location": f"{loc['block']} Block, {loc['district']}",
            "time": synced_at,
            "message_en": f"Nighttime minimum may drop to {min_temp}°C.",
            "message_hi": f"रात का न्यूनतम तापमान {min_temp}°C तक गिर सकता है।",
            "description_en": f"Low minimum ({min_temp}°C) creates frost risk for mustard, potato, and vegetables.",
            "description_hi": f"कम तापमान ({min_temp}°C) से सरसों, आलू और सब्जियों में पाले का खतरा है।",
            "recommended_en": "Apply light evening irrigation to maintain soil warmth.",
            "recommended_hi": "मिट्टी में गर्माहट बनाए रखने हेतु शाम को हल्की सिंचाई दें।",
            "status": "Active",
        })

    if break_prob >= 5 or (rain_7d < 5 and m["is_monsoon_season"]):
        alerts_list.append({
            "id": f"ALT-DRY-{loc_key}",
            "category": "break",
            "severity": "MODERATE",
            "type": "Dry Spell / Break Risk",
            "type_hi": "शुष्क दौर / ब्रेक जोखिम",
            "location": f"{loc['block']} Block, {loc['district']}",
            "time": synced_at,
            "message_en": f"Low 7-day rain ({rain_7d} mm); break probability {break_prob}%.",
            "message_hi": f"अगले 7 दिनों में कम वर्षा ({rain_7d} मिमी); ब्रेक संभावना {break_prob}%।",
            "description_en": f"Up to {m['expected_dry_days_14d']} consecutive dry days (<2.5 mm) projected within the 14-day outlook.",
            "description_hi": f"अगले 14 दिनों में लगातार {m['expected_dry_days_14d']} सूखे दिन संभावित हैं।",
            "recommended_en": "Plan light evening irrigation and apply organic mulching.",
            "recommended_hi": "शाम को हल्की सिंचाई और मल्चिंग की व्यवस्था करें।",
            "status": "Active",
        })

    if onset_prob >= 21:
        alerts_list.append({
            "id": f"ALT-ONSET-{loc_key}",
            "category": "onset",
            "severity": "LOW",
            "type": "Monsoon Arrival Likely Soon",
            "type_hi": "मानसून आगमन की संभावना",
            "location": f"{loc['panchayat']} Panchayat",
            "time": synced_at,
            "message_en": f"Monsoon arrival chance over the next 7 days is {onset_prob}%.",
            "message_hi": f"अगले 7 दिनों में मानसून आगमन की संभावना {onset_prob}% है।",
            "description_en": f"Conditions look favorable for monsoon arrival in {loc['block']} ({onset_prob}% chance over 7 days).",
            "description_hi": f"{loc['block']} में अगले 7 दिनों में मानसून आने के अच्छे संकेत हैं ({onset_prob}% संभावना)।",
            "recommended_en": "Prepare field bunds, drainage, and seed treatment for sowing.",
            "recommended_hi": "बुवाई के लिए मेड़बंदी, जल निकासी और बीज उपचार तैयार रखें।",
            "status": "Active",
        })

    if not alerts_list:
        t_txt = f"{temp_c}°C" if temp_c is not None else "N/A"
        h_txt = f"{humidity}%" if humidity is not None else "N/A"
        alerts_list.append({
            "id": f"ALT-NORM-{loc_key}",
            "category": "general",
            "severity": "LOW",
            "type": "Stable Weather — No Active Hazards",
            "type_hi": "सामान्य मौसम — कोई गंभीर चेतावनी नहीं",
            "location": f"{loc['block']} Block, {loc['district']}",
            "time": synced_at,
            "message_en": f"No extreme warnings. Temp {t_txt}, RH {h_txt}, 7d rain {rain_7d} mm.",
            "message_hi": f"कोई गंभीर चेतावनी नहीं। तापमान {t_txt}, नमी {h_txt}, 7-दिन वर्षा {rain_7d} मिमी।",
            "description_en": f"Conditions in {loc['block']} are calm ({t_txt}, {h_txt} RH, {rain_7d} mm in 7d).",
            "description_hi": f"{loc['block']} में मौसम सामान्य है ({t_txt}, नमी {h_txt}, 7-दिन वर्षा {rain_7d} मिमी)।",
            "recommended_en": "Continue routine field monitoring and crop management.",
            "recommended_hi": "नियमित फसल निगरानी जारी रखें।",
            "status": "Active",
        })

    return alerts_list


# 1. Location Hierarchy
@router.get("/locations/stats")
def get_location_stats():
    return {
        "total_locations": len(LOCATIONS),
        "total_states": len(STATES_LIST),
        "total_districts": len(set((x["state"], x["district"]) for x in LOCATIONS)),
        "total_blocks": len(set(x["block_id"] for x in LOCATIONS)),
    }


@router.get("/locations/states")
def get_states():
    return {"states": STATES_LIST}


@router.get("/locations/districts")
def get_districts(state: str = Query(..., max_length=120)):
    dists = sorted(list(set(item["district"] for item in LOCATIONS if item["state"] == state)))
    return {"districts": dists}


@router.get("/locations/blocks")
def get_blocks(district: str = Query(..., max_length=120)):
    blks = sorted(list(set(item["block"] for item in LOCATIONS if item["district"] == district)))
    return {"blocks": blks}


@router.get("/locations/panchayats")
def get_panchayats(block: str = Query(..., max_length=120)):
    panchs = [
        {
            "id": item["id"],
            "name": item["panchayat"],
            "block_id": item["block_id"],
            "lat": item["lat"],
            "lon": item["lon"],
        }
        for item in LOCATIONS if item["block"] == block
    ]
    return {"panchayats": panchs}


@router.get("/locations/search")
def search_locations(q: str = Query(..., min_length=1, max_length=80)):
    query = q.strip().lower()
    results = []
    for item in LOCATIONS:
        if (
            query in item["block"].lower()
            or query in item["district"].lower()
            or query in item["panchayat"].lower()
            or query in item["state"].lower()
        ):
            results.append(item)
            if len(results) >= 15:
                break
    return {"results": results}


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return r * 2 * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))


@router.get("/locations/nearest")
def get_nearest_location(
    lat: float = Query(..., ge=-90.0, le=90.0),
    lon: float = Query(..., ge=-180.0, le=180.0),
):
    nearest, distance_km = _find_nearest_static_loc(lat, lon)
    return {
        "location": nearest,
        "distance_km": round(distance_km, 1),
    }


@router.get("/locations/geocode")
async def geocode_locations(
    q: str = Query(..., min_length=2, max_length=120),
    limit: int = Query(12, ge=1, le=20),
):
    results = await geocode_india(q, limit=limit)
    if not results:
        # Graceful offline fallback to local index
        query = q.strip().lower()
        for item in LOCATIONS:
            if (
                query in item["block"].lower()
                or query in item["district"].lower()
                or query in item["panchayat"].lower()
                or query in item["state"].lower()
            ):
                results.append(item)
                if len(results) >= limit:
                    break
    return {"results": results}


@router.get("/locations/reverse")
async def reverse_location(
    lat: float = Query(..., ge=-90.0, le=90.0),
    lon: float = Query(..., ge=-180.0, le=180.0),
):
    live = await reverse_geocode_india(lat, lon)
    if live:
        return {"location": live, "distance_km": 0.0, "exact": True}

    nearest, distance_km = _find_nearest_static_loc(lat, lon)
    lat_r = round(float(lat), 5)
    lon_r = round(float(lon), 5)
    return {
        "location": {
            "id": 0,
            "state": nearest["state"],
            "district": nearest["district"],
            "block": nearest["block"],
            "panchayat": f"{nearest['block']} area",
            "block_id": make_geo_block_id(lat_r, lon_r),
            "lat": lat_r,
            "lon": lon_r,
            "is_exact": True,
            "source": "fallback",
        },
        "distance_km": round(distance_km, 1),
        "exact": False,
    }


@router.get("/weather/live")
async def get_live_weather(
    location_id: Optional[str] = Query(None),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    lon: Optional[float] = Query(None, ge=-180.0, le=180.0),
    name: Optional[str] = Query(None, max_length=120),
    block: Optional[str] = Query(None, max_length=120),
    district: Optional[str] = Query(None, max_length=120),
    state: Optional[str] = Query(None, max_length=120),
):
    loc = resolve_location(location_id, lat, lon, name, block, district, state)
    weather_data = await fetch_live_atmospheric_data(loc["lat"], loc["lon"])
    return {
        "location": loc,
        "live_weather": weather_data,
        "data_availability": "live" if weather_data.get("status") == "success" else "unavailable",
        "generated_at": _utc_now_iso(),
    }


# 2. Complete Farmer Home Dashboard
@router.get("/dashboard")
async def get_dashboard(
    location_id: Optional[str] = Query(None),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    lon: Optional[float] = Query(None, ge=-180.0, le=180.0),
    name: Optional[str] = Query(None, max_length=120),
    block: Optional[str] = Query(None, max_length=120),
    district: Optional[str] = Query(None, max_length=120),
    state: Optional[str] = Query(None, max_length=120),
):
    loc = resolve_location(location_id, lat, lon, name, block, district, state)
    weather_data = await fetch_live_atmospheric_data(loc["lat"], loc["lon"])
    inference = run_live_model_inference(weather_data)
    m = _compute_metrics(weather_data, inference)
    future = weather_data.get("future_daily", [])

    if m["data_availability"] == "unavailable":
        status = "Unavailable"
        headline_en = "Live Weather Feed Temporarily Unavailable"
        headline_hi = "लाइव मौसम डेटा अभी उपलब्ध नहीं है"
        status_desc = "Upstream forecast services could not be reached. No synthetic forecast numbers are displayed."
        rainfall_status = "Unavailable"
    elif m["rain_7d_fc"] >= 40:
        status = "Active Rain"
        headline_en = "Active Rainfall Phase Forecast"
        headline_hi = "सक्रिय वर्षा दौर का पूर्वानुमान"
        status_desc = f"{m['rain_7d_fc']} mm cumulative rainfall forecast over the next 7 days (peak {m['max_daily_rain']} mm/day)."
        rainfall_status = "Above Normal"
    elif m["rain_7d_fc"] >= 10:
        status = "Moderate"
        headline_en = "Light to Moderate Rain Expected"
        headline_hi = "हल्की से मध्यम बारिश की संभावना"
        status_desc = f"{m['rain_7d_fc']} mm expected over the next 7 days."
        rainfall_status = "Normal"
    elif m["is_monsoon_season"]:
        status = "Dry / Weak"
        headline_en = "Weak Monsoon / Dry Spell Phase"
        headline_hi = "कमजोर मानसून / शुष्क दौर"
        status_desc = f"Only {m['rain_7d_fc']} mm forecast over the next 7 days during monsoon season."
        rainfall_status = "Below Normal"
    else:
        status = "Off-Season Dry"
        headline_en = "Post-Monsoon / Dry Season Conditions"
        headline_hi = "गैर-मानसूनी शुष्क मौसम स्थिति"
        status_desc = f"Outside core JJAS monsoon season ({m['rain_7d_fc']} mm forecast in next 7 days)."
        rainfall_status = "Seasonal Dry"

    daily_normal = round(m["seasonal_7d_normal"] / 7.0, 1)
    chart_data = []
    for d in future:
        dt_obj = datetime.strptime(d["date"], "%Y-%m-%d")
        chart_data.append({
            "date": dt_obj.strftime("%d %b"),
            "rainfall_mm": round(float(d.get("rainfall_mm") or 0.0), 1),
            "normal_mm": daily_normal,
            "max_temp": d.get("max_temp"),
            "min_temp": d.get("min_temp"),
        })

    rain_w1 = round(sum(float(d.get("rainfall_mm") or 0.0) for d in future[:7]), 1)
    rain_w2 = round(sum(float(d.get("rainfall_mm") or 0.0) for d in future[7:14]), 1)

    forecast_windows = [
        {
            "window": "Next 7 Days",
            "status": "Active Rain" if rain_w1 >= 35 else ("Light Rain" if rain_w1 >= 5 else "Dry"),
            "rainfall_mm": f"{rain_w1} mm",
            "risk": "High" if m["heavy_rain_risk"] >= 60 else ("Moderate" if m["heavy_rain_risk"] >= 35 else "Low"),
        },
        {
            "window": "8–14 Days",
            "status": "Active Rain" if rain_w2 >= 35 else ("Light Rain" if rain_w2 >= 5 else "Dry Outlook"),
            "rainfall_mm": f"{rain_w2} mm" if len(future) > 7 else "Limited horizon",
            "risk": "High" if m["break_14_prob"] >= 40 else ("Moderate" if m["break_14_prob"] >= 12 else "Low"),
        },
        {
            "window": "Onset Model (7d / 14d)",
            "status": f"{m['onset_prob']}% / {m['onset_14_prob']}%",
            "rainfall_mm": "Threshold: 21% / 25%",
            "risk": "Elevated" if m["onset_prob"] >= 21 else "Low",
        },
        {
            "window": "Break Model (7d / 14d)",
            "status": f"{m['break_prob']}% / {m['break_14_prob']}%",
            "rainfall_mm": "Threshold: 5% / 12%",
            "risk": "Elevated" if m["break_prob"] >= 5 else "Low",
        },
    ]

    adv_sample = generate_crop_advisory(
        crop="Soybean" if m["is_monsoon_season"] else "Wheat",
        growth_stage="Sowing" if m["is_monsoon_season"] else "Vegetative",
        rain_7d=m["rain_7d_fc"],
        heavy_rain_risk=m["heavy_rain_risk"],
        break_prob=m["break_prob"],
        temp_c=weather_data.get("current", {}).get("temperature_c"),
        humidity_pct=weather_data.get("current", {}).get("humidity_pct"),
    )

    alerts_preview = _build_dynamic_alerts(loc, weather_data, m)

    return {
        "location": loc,
        "generated_at": _utc_now_iso(),
        "data_availability": m["data_availability"],
        "data_source": weather_data.get("source"),
        "weather_status": weather_data.get("status"),
        "model_version": "xgboost-v1.0-final-calibrated",
        "uncertainty": m["uncertainty"],
        "kpis": {
            "onset_4d_proxy": m["onset_4d_proxy_pct"],
            "onset_probability": m["onset_prob"],
            "onset_14_probability": m["onset_14_prob"],
            "break_probability": m["break_prob"],
            "break_14_probability": m["break_14_prob"],
            "heavy_rain_risk": m["heavy_rain_risk"],
            "rainfall_anomaly": m["rainfall_anomaly"],
            "current_rainfall": m["current_rainfall"],
            "rain_4d_mm": m["rain_4d_fc"],
            "rain_7d_mm": m["rain_7d_fc"],
            "rain_14d_mm": m["rain_14d_fc"],
            "max_temp_7d": m["max_temp_7d"],
            "min_temp_7d": m["min_temp_7d"],
            "consecutive_dry_days": m["consecutive_dry_days"],
            "expected_dry_days_14d": m["expected_dry_days_14d"],
            "is_monsoon_season": m["is_monsoon_season"],
        },
        "model_outputs": m["model_outputs"],
        "monsoon_status": {
            "status": status,
            "headline_en": headline_en,
            "headline_hi": headline_hi,
            "description": status_desc,
            "rainfall_condition": rainfall_status,
        },
        "forecast_windows": forecast_windows,
        "rainfall_chart": chart_data,
        "crop_preview": {
            "crop": "Soybean" if m["is_monsoon_season"] else "Wheat",
            "stage": "Sowing" if m["is_monsoon_season"] else "Vegetative",
            "advisory_en": adv_sample["why_advisory"]["en"],
            "advisory_hi": adv_sample["why_advisory"]["hi"],
        },
        "alerts_preview": alerts_preview,
        "live_weather": weather_data,
    }


# 3. Dedicated Monsoon Onset Endpoint (4d forecast proxy + 7d & 14d calibrated XGBoost)
@router.get("/onset")
async def get_onset_outlook(
    location_id: Optional[str] = Query(None),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    lon: Optional[float] = Query(None, ge=-180.0, le=180.0),
    name: Optional[str] = Query(None, max_length=120),
    block: Optional[str] = Query(None, max_length=120),
    district: Optional[str] = Query(None, max_length=120),
    state: Optional[str] = Query(None, max_length=120),
):
    loc = resolve_location(location_id, lat, lon, name, block, district, state)
    weather_data = await fetch_live_atmospheric_data(loc["lat"], loc["lon"])
    inference = run_live_model_inference(weather_data)
    m = _compute_metrics(weather_data, inference)
    hist = await fetch_historical_monsoon(loc["lat"], loc["lon"])

    expected_window = (
        hist["kpis"]["avg_onset_date"] if hist and hist.get("kpis") else "Early–Mid June (historical)"
    )

    return {
        "location": loc,
        "generated_at": _utc_now_iso(),
        "data_availability": m["data_availability"],
        "data_source": weather_data.get("source"),
        "model_version": "xgboost-v1.0-final-calibrated",
        "is_monsoon_season": m["is_monsoon_season"],
        "expected_onset_window": expected_window,
        "windows": [
            {
                "id": "onset_4d_proxy",
                "label": "Next 4 Days",
                "label_hi": "अगले 4 दिन",
                "horizon_days": 4,
                "probability_pct": m["onset_4d_proxy_pct"],
                "forecast_rain_mm": m["rain_4d_fc"],
                "source_type": "forecast_proxy",
                "threshold_pct": None,
                "note": "Short-term rainfall outlook for the next 4 days.",
            },
            {
                "id": "onset_7d",
                "label": "Next 7 Days",
                "label_hi": "अगले 7 दिन",
                "horizon_days": 7,
                "probability_pct": m["onset_prob"] if m["data_availability"] == "live" else None,
                "forecast_rain_mm": m["rain_7d_fc"],
                "source_type": "calibrated_ml",
                "threshold_pct": 21,
                "alert_triggered": m["onset_prob"] >= 21,
                "note": "7-day monsoon arrival outlook based on current weather patterns.",
            },
            {
                "id": "onset_14d",
                "label": "Next 14 Days",
                "label_hi": "अगले 14 दिन",
                "horizon_days": 14,
                "probability_pct": m["onset_14_prob"] if m["data_availability"] == "live" else None,
                "forecast_rain_mm": m["rain_14d_fc"],
                "source_type": "calibrated_ml",
                "threshold_pct": 25,
                "alert_triggered": m["onset_14_prob"] >= 25,
                "note": "14-day monsoon arrival outlook based on current weather patterns.",
            },
        ],
        "historical_onsets": [
            {"year": row["year"], "onset_date": row["onset_date"], "rainfall": row["rainfall"]}
            for row in (hist.get("annual_series", []) if hist else [])
        ],
        "uncertainty": m["uncertainty"],
    }


# 4. Dedicated Monsoon Break / Dry-Spell Endpoint
@router.get("/break")
async def get_break_outlook(
    location_id: Optional[str] = Query(None),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    lon: Optional[float] = Query(None, ge=-180.0, le=180.0),
    name: Optional[str] = Query(None, max_length=120),
    block: Optional[str] = Query(None, max_length=120),
    district: Optional[str] = Query(None, max_length=120),
    state: Optional[str] = Query(None, max_length=120),
):
    loc = resolve_location(location_id, lat, lon, name, block, district, state)
    weather_data = await fetch_live_atmospheric_data(loc["lat"], loc["lon"])
    inference = run_live_model_inference(weather_data)
    m = _compute_metrics(weather_data, inference)
    future = weather_data.get("future_daily", [])
    hist = await fetch_historical_monsoon(loc["lat"], loc["lon"])

    return {
        "location": loc,
        "generated_at": _utc_now_iso(),
        "data_availability": m["data_availability"],
        "data_source": weather_data.get("source"),
        "model_version": "xgboost-v1.0-final-calibrated",
        "is_monsoon_season": m["is_monsoon_season"],
        "summary": {
            "break_7d_probability_pct": m["break_prob"] if m["data_availability"] == "live" else None,
            "break_14d_probability_pct": m["break_14_prob"] if m["data_availability"] == "live" else None,
            "current_consecutive_dry_days": m["consecutive_dry_days"],
            "expected_dry_spell_days_next_14d": m["expected_dry_days_14d"],
            "expected_deficit_7d_mm": m["deficit_7d_mm"],
            "expected_deficit_14d_mm": m["deficit_14d_mm"],
            "seasonal_7d_reference_mm": m["seasonal_7d_normal"],
            "seasonal_14d_reference_mm": m["seasonal_14d_normal"],
        },
        "thresholds": {"break_7d_pct": 5, "break_14d_pct": 12},
        "daily_dry_flags": [
            {
                "date": datetime.strptime(d["date"], "%Y-%m-%d").strftime("%d %b"),
                "rainfall_mm": round(float(d.get("rainfall_mm") or 0.0), 1),
                "is_dry": float(d.get("rainfall_mm") or 0.0) < 2.5,
            }
            for d in future[:14]
        ],
        "historical_breaks": [
            {"year": row["year"], "breaks": row["breaks"], "anomaly": row["anomaly"]}
            for row in (hist.get("annual_series", []) if hist else [])
        ],
        "uncertainty": m["uncertainty"],
    }


# 5. Forecast Horizon API
@router.get("/forecast")
async def get_forecast(
    location_id: Optional[str] = Query(None),
    days: int = Query(16, ge=1, le=30),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    lon: Optional[float] = Query(None, ge=-180.0, le=180.0),
    name: Optional[str] = Query(None, max_length=120),
    block: Optional[str] = Query(None, max_length=120),
    district: Optional[str] = Query(None, max_length=120),
    state: Optional[str] = Query(None, max_length=120),
):
    loc = resolve_location(location_id, lat, lon, name, block, district, state)
    weather_data = await fetch_live_atmospheric_data(loc["lat"], loc["lon"])
    inference = run_live_model_inference(weather_data)
    m = _compute_metrics(weather_data, inference)
    future = weather_data.get("future_daily", [])

    w1_rain = round(sum(float(d.get("rainfall_mm") or 0.0) for d in future[:7]), 1)
    w2_rain = round(sum(float(d.get("rainfall_mm") or 0.0) for d in future[7:14]), 1)
    w1_prob = max([int(d.get("precip_prob_max") or 0) for d in future[:7]], default=0)
    w2_prob = max([int(d.get("precip_prob_max") or 0) for d in future[7:14]], default=0)

    periods = [
        {
            "period": "NEXT 7 DAYS",
            "rainfall": "Active Rain" if w1_rain >= 35 else ("Light Rain" if w1_rain >= 5 else "Dry"),
            "rainfall_range": f"{w1_rain} mm",
            "onset": m["onset_prob"],
            "break_risk": m["break_prob"],
            "heavy_rain": w1_prob,
            "data_status": m["data_availability"],
        },
        {
            "period": "8–14 DAYS",
            "rainfall": "Active Rain" if w2_rain >= 35 else ("Light Rain" if w2_rain >= 5 else "Dry"),
            "rainfall_range": f"{w2_rain} mm" if len(future) > 7 else "Beyond range",
            "onset": m["onset_14_prob"],
            "break_risk": m["break_14_prob"],
            "heavy_rain": w2_prob,
            "data_status": m["data_availability"] if len(future) > 7 else "limited",
        },
        {
            "period": "EXTENDED (15+ DAYS)",
            "rainfall": "Extended",
            "rainfall_range": f"{round(sum(float(d.get('rainfall_mm') or 0.0) for d in future[14:]), 1)} mm",
            "onset": m["onset_14_prob"],
            "break_risk": m["break_14_prob"],
            "heavy_rain": max([int(d.get("precip_prob_max") or 0) for d in future[14:]], default=0),
            "data_status": "extended" if len(future) > 14 else "unavailable",
        },
        {
            "period": "MODEL THRESHOLDS",
            "rainfall": "2023 Validation",
            "rainfall_range": "Isotonic Policy",
            "onset": 21,
            "break_risk": 5,
            "heavy_rain": 65,
            "data_status": "policy",
        },
    ]

    timeline = []
    daily_normal = round(m["seasonal_7d_normal"] / 7.0, 1)
    for i in range(min(days, len(future))):
        d = future[i]
        dt_obj = datetime.strptime(d["date"], "%Y-%m-%d")
        timeline.append({
            "date": dt_obj.strftime("%d %b"),
            "rainfall_mm": round(float(d.get("rainfall_mm") or 0.0), 1),
            "normal_mm": daily_normal,
            "onset_prob": m["onset_prob"] if i < 7 else m["onset_14_prob"],
            "break_prob": m["break_prob"] if i < 7 else m["break_14_prob"],
            "heavy_rain_prob": int(d.get("precip_prob_max") or 0),
            "max_temp": d.get("max_temp"),
            "min_temp": d.get("min_temp"),
        })

    return {
        "location": loc,
        "generated_at": _utc_now_iso(),
        "data_availability": m["data_availability"],
        "horizon_days": len(timeline),
        "periods": periods,
        "timeline": timeline,
        "model_version": "xgboost-v1.0-final-calibrated",
        "data_source": weather_data.get("source"),
        "uncertainty": m["uncertainty"],
    }


# 6. Crop Advisory Engine API
@router.get("/advisory")
async def get_advisory(
    crop: str = Query("Soybean", pattern="^(Soybean|Paddy|Cotton|Maize|Pulses|Wheat)$"),
    growth_stage: str = Query("Sowing", pattern="^(Pre-sowing|Sowing|Vegetative|Flowering|Fruiting|Harvest)$"),
    location_id: Optional[str] = Query(None),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    lon: Optional[float] = Query(None, ge=-180.0, le=180.0),
    name: Optional[str] = Query(None, max_length=120),
    block: Optional[str] = Query(None, max_length=120),
    district: Optional[str] = Query(None, max_length=120),
    state: Optional[str] = Query(None, max_length=120),
):
    loc = resolve_location(location_id, lat, lon, name, block, district, state)
    weather_data = await fetch_live_atmospheric_data(loc["lat"], loc["lon"])
    inference = run_live_model_inference(weather_data)
    m = _compute_metrics(weather_data, inference)
    curr = weather_data.get("current", {})

    adv = generate_crop_advisory(
        crop=crop,
        growth_stage=growth_stage,
        rain_7d=m["rain_7d_fc"],
        heavy_rain_risk=m["heavy_rain_risk"],
        break_prob=m["break_prob"],
        temp_c=curr.get("temperature_c"),
        humidity_pct=curr.get("humidity_pct"),
    )

    return {
        "location": loc,
        "crop": crop,
        "growth_stage": growth_stage,
        "risk_level": adv["risk_level"],
        "weather_condition": adv["weather_condition"],
        "weather_condition_hi": adv["weather_condition_hi"],
        "why_advisory": adv["why_advisory"],
        "recommended_actions": adv["recommended_actions"],
        "things_to_avoid": adv["things_to_avoid"],
        "data_availability": m["data_availability"],
        "data_source": weather_data.get("source"),
        "model_version": "agronomic-rules-v2 + xgboost-v1.0-final",
        "generated_at": _utc_now_iso(),
        "disclaimer": "Rule-based agronomic decision support driven by live forecasts — verify critical interventions with your local Krishi Vigyan Kendra (KVK).",
    }


# 7. Historical Analysis API (Real 10-Year ERA5 Archive)
@router.get("/history")
async def get_history(
    location_id: Optional[str] = Query(None),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    lon: Optional[float] = Query(None, ge=-180.0, le=180.0),
    name: Optional[str] = Query(None, max_length=120),
    block: Optional[str] = Query(None, max_length=120),
    district: Optional[str] = Query(None, max_length=120),
    state: Optional[str] = Query(None, max_length=120),
):
    loc = resolve_location(location_id, lat, lon, name, block, district, state)
    hist = await fetch_historical_monsoon(loc["lat"], loc["lon"])
    if hist:
        return {"location": loc, "data_availability": "archive", "generated_at": _utc_now_iso(), **hist}

    return {
        "location": loc,
        "data_availability": "unavailable",
        "unavailable": True,
        "generated_at": _utc_now_iso(),
        "kpis": {
            "avg_monsoon_rainfall": 0,
            "avg_onset_date": "N/A",
            "avg_break_periods": 0,
            "wettest_year": "N/A",
            "wettest_anomaly": 0,
            "driest_year": "N/A",
            "driest_anomaly": 0,
        },
        "annual_series": [],
        "label": "Historical ERA5 archive is temporarily unreachable. Please retry in a moment.",
        "source": "Unavailable",
    }


# 8. Climate Signals API
@router.get("/climate-signals")
async def get_climate_signals():
    ref_weather = await fetch_live_atmospheric_data(21.90, 77.90)
    curr = ref_weather.get("current", {})
    live_ok = ref_weather.get("status") == "success"
    rh = float(curr.get("humidity_pct") or 60.0)
    rain = float(curr.get("current_rain_mm") or 0.0)
    olr_est = round(max(160.0, min(280.0, 265.0 - (rh - 50.0) * 0.9 - rain * 1.2)), 1)
    olr_anom = round(olr_est - 225.0, 1)

    olr_badge = "CONVECTIVE" if olr_anom < -10 else ("SUBSIDENCE" if olr_anom > 10 else "NEUTRAL")
    signals = [
        {
            "id": "ENSO",
            "name": "El Niño–Southern Oscillation (ONI)",
            "state": "Neutral (-0.2 °C)",
            "trend": "Reference baseline input",
            "influence": "ENSO neutral / weak La Niña states historically favor normal-to-above-normal Indian Summer Monsoon rainfall.",
            "influence_hi": "ENSO न्यूट्रल / हल्का ला-नीना भारतीय मानसून के लिए सामान्यतः अनुकूल होता है।",
            "confidence": "NOAA ONI Reference (static baseline)",
            "badge": "REFERENCE",
            "is_live": False,
        },
        {
            "id": "IOD",
            "name": "Indian Ocean Dipole (DMI)",
            "state": "Positive (+0.42 °C)",
            "trend": "Reference baseline input",
            "influence": "Positive IOD boosts cross-equatorial moisture transport toward peninsular and central India.",
            "influence_hi": "सकारात्मक IOD भारतीय प्रायद्वीप की ओर नमी प्रवाह बढ़ाता है।",
            "confidence": "BoM DMI Reference (static baseline)",
            "badge": "REFERENCE",
            "is_live": False,
        },
        {
            "id": "MJO",
            "name": "Madden–Julian Oscillation (RMM)",
            "state": "Phase 3 (RMM Amp 0.96)",
            "trend": "Reference baseline input",
            "influence": "Phases 2–4 over the Indian Ocean tend to trigger active monsoon pulses over India.",
            "influence_hi": "हिंद महासागर में चरण 2–4 सक्रिय मानसून गतिविधि को बढ़ावा देते हैं।",
            "confidence": "BoM RMM Reference (static baseline)",
            "badge": "REFERENCE",
            "is_live": False,
        },
        {
            "id": "OLR",
            "name": "Outgoing Longwave Radiation (Proxy)",
            "state": f"{olr_est} W/m² ({'+' if olr_anom > 0 else ''}{olr_anom} W/m²)" if live_ok else "Unavailable",
            "trend": f"Central India RH {round(rh)}%, Rain {rain} mm" if live_ok else "Live feed unreachable",
            "influence": (
                "Negative anomaly indicates deep clouds and stronger convection."
                if olr_anom < -10
                else ("Positive anomaly indicates clearer skies and weaker convective rain." if olr_anom > 10 else "Near-neutral radiation balance.")
            ),
            "influence_hi": (
                "ऋणात्मक विचलन घने बादलों और सक्रिय वर्षा की संभावना दर्शाता है।"
                if olr_anom < -10
                else ("धनात्मक विचलन साफ आसमान और कमजोर वर्षा गतिविधि दर्शाता है।" if olr_anom > 10 else "सामान्य विकिरण संतुलन।")
            ),
            "confidence": f"Live Proxy ({ref_weather.get('source')})",
            "badge": olr_badge if live_ok else "UNAVAILABLE",
            "is_live": live_ok,
        },
    ]

    return {
        "overall_signal": {
            "status": "Planetary Boundary Conditions & Live Convective Signal",
            "status_hi": "वैश्विक जलवायु सीमा संकेत एवं लाइव संवहन स्थिति",
            "summary": "Our 34-feature XGBoost models combine global indices (ENSO, IOD, MJO) with local rainfall, wind shear, humidity, and OLR anomaly. OLR proxy reflects live atmospheric conditions; ENSO/IOD/MJO display clearly labeled reference baselines.",
        },
        "signals": signals,
        "generated_at": _utc_now_iso(),
        "evaluated_at": ref_weather.get("synced_at", datetime.now().strftime("%d %b %Y, %I:%M %p IST")),
    }


# 9. Alerts API (DB-backed duplicate suppression + preferences aware)
@router.get("/alerts")
async def get_alerts(
    location_id: Optional[str] = Query(None),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    lon: Optional[float] = Query(None, ge=-180.0, le=180.0),
    name: Optional[str] = Query(None, max_length=120),
    block: Optional[str] = Query(None, max_length=120),
    district: Optional[str] = Query(None, max_length=120),
    state: Optional[str] = Query(None, max_length=120),
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    loc = resolve_location(location_id, lat, lon, name, block, district, state)
    weather_data = await fetch_live_atmospheric_data(loc["lat"], loc["lon"])
    inference = run_live_model_inference(weather_data)
    m = _compute_metrics(weather_data, inference)
    raw_alerts = _build_dynamic_alerts(loc, weather_data, m)

    persisted_alerts = sync_block_notifications(
        db=db,
        block_code=loc["block_id"],
        alerts_list=raw_alerts,
        user_id=user.id if user else None,
    )

    return {
        "alerts": persisted_alerts,
        "location": loc,
        "twilio_configured": settings.twilio_configured,
        "data_availability": m["data_availability"],
        "data_source": weather_data.get("source"),
        "generated_at": _utc_now_iso(),
        "duplicate_prevention": "daily_dedup_key",
    }


@router.get("/alerts/gateway-status")
def get_gateway_status():
    return {
        "twilio_configured": settings.twilio_configured,
        "web_alerts_active": True,
        "whatsapp_share_ready": True,
        "duplicate_prevention": True,
    }


@router.post("/alerts/acknowledge")
def acknowledge_alert(
    payload: Dict[str, Any] = Body(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    alert_id = str(payload.get("alert_id", "")).strip()
    if not alert_id or len(alert_id) > 120:
        return {"status": "error", "message": "Invalid alert_id."}

    acknowledge_notification(db, alert_id)
    record_audit_log(
        db,
        action="alerts.acknowledge",
        status_value="success",
        actor_user_id=user.id,
        resource=f"alert:{alert_id}",
    )
    return {"status": "success", "alert_id": alert_id, "message": f"Alert {alert_id} acknowledged."}


# 10. Hyperlocal Map Data (Real Calibrated XGBoost Snapshots)
@router.get("/map/data")
def get_map_data(
    date: Optional[str] = Query("2025-06-27"),
    state: Optional[str] = Query(None, max_length=100),
):
    target_date = date if date in MAP_SNAPSHOTS else (
        "2025-06-27" if "2025-06-27" in MAP_SNAPSHOTS else next(iter(MAP_SNAPSHOTS.keys()), "")
    )
    snap = MAP_SNAPSHOTS.get(target_date, {})

    features = []
    counts = {"HIGH": 0, "MODERATE": 0, "LOW": 0}
    st_filter = state.strip().lower() if state else ""

    for loc in LOCATIONS:
        if st_filter and st_filter != "all" and loc["state"].lower() != st_filter:
            continue
        row = snap.get(loc["block_id"])
        if not row:
            continue
        onset_7, onset_14, break_7, break_14, combined_risk, alert_level = row
        if alert_level in ("RED", "ORANGE"):
            risk = "HIGH"
        elif alert_level == "YELLOW":
            risk = "MODERATE"
        else:
            risk = "LOW"
        counts[risk] += 1

        features.append({
            "id": loc["id"],
            "state": loc["state"],
            "district": loc["district"],
            "block": loc["block"],
            "panchayat": loc["panchayat"],
            "block_id": loc["block_id"],
            "lat": loc["lat"],
            "lon": loc["lon"],
            "alert_level": alert_level,
            "risk_level": risk,
            "onset_probability": round(onset_7 * 100, 1),
            "onset_14_probability": round(onset_14 * 100, 1),
            "break_probability": round(break_7 * 100, 1),
            "break_14_probability": round(break_14 * 100, 1),
            "combined_risk": round(combined_risk * 100, 1),
        })

    return {
        "features": features,
        "snapshot_date": target_date,
        "snapshot_label": SNAPSHOT_LABELS.get(target_date, target_date),
        "available_dates": [
            {"date": k, "label": SNAPSHOT_LABELS.get(k, k)}
            for k in sorted(MAP_SNAPSHOTS.keys())
        ],
        "states": STATES_LIST,
        "counts": counts,
        "data_availability": "snapshot",
        "model_version": "xgboost-v1.0-final-calibrated",
        "id_alignment_note": "Snapshot rows mapped by block_id; see Researcher Data Quality panel for LGD reconciliation status.",
    }
