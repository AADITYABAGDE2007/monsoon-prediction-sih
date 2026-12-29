import asyncio
import re
import time
from typing import Any, Dict, List, Optional, Tuple

import httpx

NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search"
NOMINATIM_REVERSE_URL = "https://nominatim.openstreetmap.org/reverse"
OPEN_METEO_GEO_URL = "https://geocoding-api.open-meteo.com/v1/search"

USER_AGENT = "MonsoonMitra/2.1 (https://monsoonmitra-frontend.onrender.com; team@monsoonmitra.in)"

_CACHE_TTL_SECONDS = 86400  # 24 hours
_MAX_CACHE_ENTRIES = 2000
_MIN_NOMINATIM_INTERVAL = 1.1  # Respect OSM Nominatim 1 req/s usage policy

_SEARCH_CACHE: Dict[str, Tuple[float, List[Dict[str, Any]]]] = {}
_REVERSE_CACHE: Dict[Tuple[float, float], Tuple[float, Dict[str, Any]]] = {}
_nominatim_lock = asyncio.Lock()
_last_nominatim_call = 0.0

_SUFFIX_RE = re.compile(
    r"\s+(District|Tehsil|Tahsil|Taluka|Taluk|Block|Subdistrict|Sub-District|Mandal|C\.?D\.?\s*Block|Division)$",
    re.IGNORECASE,
)


def make_geo_block_id(lat: float, lon: float) -> str:
    """Generates a SAFE_ID_RE-compliant identifier unique to ~11m coordinates."""
    lat_i = int(round(lat * 10000))
    lon_i = int(round(lon * 10000))
    lat_tag = f"N{abs(lat_i)}" if lat_i >= 0 else f"S{abs(lat_i)}"
    lon_tag = f"E{abs(lon_i)}" if lon_i >= 0 else f"W{abs(lon_i)}"
    return f"GEO_{lat_tag}_{lon_tag}"


def _clean_admin_name(raw: Optional[str]) -> str:
    if not raw:
        return ""
    cleaned = _SUFFIX_RE.sub("", str(raw).strip()).strip()
    return cleaned or str(raw).strip()


def _prune_cache(cache: dict) -> None:
    if len(cache) <= _MAX_CACHE_ENTRIES:
        return
    oldest = sorted(cache.items(), key=lambda kv: kv[1][0])[: _MAX_CACHE_ENTRIES // 4]
    for k, _ in oldest:
        cache.pop(k, None)


def _extract_nominatim_location(item: Dict[str, Any], fallback_lat: Optional[float] = None, fallback_lon: Optional[float] = None) -> Optional[Dict[str, Any]]:
    try:
        lat = float(item["lat"]) if "lat" in item else float(fallback_lat)  # type: ignore[arg-type]
        lon = float(item["lon"]) if "lon" in item else float(fallback_lon)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return None

    addr = item.get("address") or {}
    raw_name = str(item.get("name") or "").strip()

    village = (
        addr.get("village")
        or addr.get("hamlet")
        or addr.get("isolated_dwelling")
        or addr.get("suburb")
        or addr.get("neighbourhood")
        or addr.get("locality")
        or addr.get("town")
        or addr.get("municipality")
        or addr.get("city_district")
        or addr.get("city")
        or raw_name
    )
    village = str(village or "").strip()

    block = _clean_admin_name(
        addr.get("county")
        or addr.get("subdistrict")
        or addr.get("municipality")
        or addr.get("town")
        or addr.get("city")
        or village
    )

    district = _clean_admin_name(
        addr.get("state_district")
        or addr.get("district")
        or addr.get("county")
        or addr.get("city")
        or block
    )

    state = str(addr.get("state") or addr.get("region") or "").strip()

    if not village:
        village = block or district or "Selected Place"
    if not block:
        block = village
    if not district:
        district = block

    lat_r = round(lat, 5)
    lon_r = round(lon, 5)
    place_type = str(item.get("addresstype") or item.get("type") or "village")

    label_parts = [p for p in [village, block if block.lower() != village.lower() else "", district if district.lower() not in (village.lower(), block.lower()) else "", state] if p]

    return {
        "id": 0,
        "state": state or "India",
        "district": district,
        "block": block,
        "panchayat": village,
        "block_id": make_geo_block_id(lat_r, lon_r),
        "lat": lat_r,
        "lon": lon_r,
        "display_name": ", ".join(label_parts),
        "place_type": place_type,
        "is_exact": True,
        "source": "openstreetmap",
    }


async def _nominatim_get(url: str, params: Dict[str, Any]) -> Any:
    global _last_nominatim_call
    async with _nominatim_lock:
        elapsed = time.monotonic() - _last_nominatim_call
        if elapsed < _MIN_NOMINATIM_INTERVAL:
            await asyncio.sleep(_MIN_NOMINATIM_INTERVAL - elapsed)
        try:
            async with httpx.AsyncClient(
                timeout=8.0,
                headers={"User-Agent": USER_AGENT, "Accept-Language": "en"},
            ) as client:
                resp = await client.get(url, params=params)
                _last_nominatim_call = time.monotonic()
                if resp.status_code != 200:
                    return None
                return resp.json()
        except Exception:
            _last_nominatim_call = time.monotonic()
            return None


async def _open_meteo_search(query: str, limit: int = 12) -> List[Dict[str, Any]]:
    try:
        async with httpx.AsyncClient(
            timeout=6.0,
            headers={"User-Agent": USER_AGENT},
        ) as client:
            resp = await client.get(
                OPEN_METEO_GEO_URL,
                params={
                    "name": query,
                    "count": limit,
                    "language": "en",
                    "countryCode": "IN",
                    "format": "json",
                },
            )
            if resp.status_code != 200:
                return []
            rows = (resp.json() or {}).get("results") or []
    except Exception:
        return []

    out: List[Dict[str, Any]] = []
    for r in rows:
        try:
            lat_r = round(float(r["latitude"]), 5)
            lon_r = round(float(r["longitude"]), 5)
        except (KeyError, TypeError, ValueError):
            continue
        name = str(r.get("name") or "").strip()
        block = _clean_admin_name(r.get("admin3") or r.get("admin2") or name)
        district = _clean_admin_name(r.get("admin2") or block)
        state = str(r.get("admin1") or "India").strip()
        parts = [p for p in [name, block if block.lower() != name.lower() else "", district if district.lower() not in (name.lower(), block.lower()) else "", state] if p]
        out.append({
            "id": 0,
            "state": state,
            "district": district or name,
            "block": block or name,
            "panchayat": name,
            "block_id": make_geo_block_id(lat_r, lon_r),
            "lat": lat_r,
            "lon": lon_r,
            "display_name": ", ".join(parts),
            "place_type": str(r.get("feature_code") or "place"),
            "is_exact": True,
            "source": "open-meteo-geo",
        })
    return out


async def geocode_india(query: str, limit: int = 12) -> List[Dict[str, Any]]:
    q = " ".join(query.strip().split())
    if len(q) < 2:
        return []

    cache_key = q.lower()
    now = time.time()
    cached = _SEARCH_CACHE.get(cache_key)
    if cached and (now - cached[0]) < _CACHE_TTL_SECONDS:
        return cached[1][:limit]

    results: List[Dict[str, Any]] = []
    seen: set[Tuple[str, str, int, int]] = set()

    def _add(loc: Optional[Dict[str, Any]]) -> None:
        if not loc:
            return
        sig = (
            loc["panchayat"].lower(),
            loc["district"].lower(),
            int(round(loc["lat"] * 100)),
            int(round(loc["lon"] * 100)),
        )
        if sig in seen:
            return
        seen.add(sig)
        results.append(loc)

    # 1. Primary: OpenStreetMap Nominatim (covers real Indian villages like Sawajpani, Pandhurna)
    nom_data = await _nominatim_get(
        NOMINATIM_SEARCH_URL,
        {
            "q": q,
            "format": "jsonv2",
            "countrycodes": "in",
            "addressdetails": 1,
            "limit": limit,
            "accept-language": "en",
        },
    )
    if isinstance(nom_data, list):
        for item in nom_data:
            _add(_extract_nominatim_location(item))

    # 2. Secondary fallback / supplement: Open-Meteo Geocoding
    if len(results) < 5:
        om_results = await _open_meteo_search(q, limit=limit)
        for loc in om_results:
            _add(loc)

    if results:
        _SEARCH_CACHE[cache_key] = (now, results)
        _prune_cache(_SEARCH_CACHE)

    return results[:limit]


async def reverse_geocode_india(lat: float, lon: float) -> Optional[Dict[str, Any]]:
    cache_key = (round(lat, 3), round(lon, 3))
    now = time.time()
    cached = _REVERSE_CACHE.get(cache_key)
    if cached and (now - cached[0]) < _CACHE_TTL_SECONDS:
        item = dict(cached[1])
        item["lat"] = round(lat, 5)
        item["lon"] = round(lon, 5)
        item["block_id"] = make_geo_block_id(lat, lon)
        return item

    # zoom=14 gives village / hamlet / town / tehsil / district precision
    data = await _nominatim_get(
        NOMINATIM_REVERSE_URL,
        {
            "lat": round(lat, 5),
            "lon": round(lon, 5),
            "zoom": 14,
            "format": "jsonv2",
            "addressdetails": 1,
            "accept-language": "en",
        },
    )
    if isinstance(data, dict) and not data.get("error"):
        loc = _extract_nominatim_location(data, fallback_lat=lat, fallback_lon=lon)
        if loc:
            loc["lat"] = round(lat, 5)
            loc["lon"] = round(lon, 5)
            loc["block_id"] = make_geo_block_id(lat, lon)
            _REVERSE_CACHE[cache_key] = (now, loc)
            _prune_cache(_REVERSE_CACHE)
            return loc

    return None
