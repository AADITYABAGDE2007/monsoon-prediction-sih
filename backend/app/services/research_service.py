import csv
import json
import os
from typing import Dict, Any, List, Optional

BASE_DIR = os.path.dirname(os.path.dirname(__file__))
BACKEND_ROOT = os.path.abspath(os.path.join(BASE_DIR, ".."))
REPO_ROOT = os.path.abspath(os.path.join(BACKEND_ROOT, ".."))

CLEAN_LOC_PATH = os.path.join(BASE_DIR, "clean_locations.json")
MAP_SNAPSHOTS_PATH = os.path.join(BASE_DIR, "map_snapshots.json")
BLOCK_MAPPING_PATH = os.path.join(BACKEND_ROOT, "data", "block_mapping.json")
REGISTRY_PATH = os.path.join(BACKEND_ROOT, "models", "final_model_registry.json")
SCI_REPORT_PATH = os.path.join(
    BACKEND_ROOT, "forecast", "reports", "scientific_forecast_report_2025-09-30.json"
)
RISK_POLICY_PATH = os.path.join(BACKEND_ROOT, "forecast", "risk", "risk_alert_policy.json")
SHAP_CSV_PATH = os.path.join(REPO_ROOT, "frontend", "public", "data", "combined_shap_importance.csv")

_CACHE: Dict[str, Any] = {}


def _load_json(path: str, cache_key: str) -> Any:
    if cache_key in _CACHE:
        return _CACHE[cache_key]
    if not os.path.exists(path):
        return None
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    _CACHE[cache_key] = data
    return data


def get_global_shap_importance() -> List[Dict[str, Any]]:
    if "global_shap" in _CACHE:
        return _CACHE["global_shap"]
    if not os.path.exists(SHAP_CSV_PATH):
        return []
    rows: List[Dict[str, Any]] = []
    try:
        with open(SHAP_CSV_PATH, "r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for r in reader:
                rows.append({
                    "feature": r["feature"],
                    "mean_abs_shap": round(float(r["mean_abs_shap"]), 5),
                })
    except Exception as e:
        print(f"[research_service] SHAP CSV load warning: {e}")
    _CACHE["global_shap"] = rows
    return rows


def get_model_performance_payload() -> Dict[str, Any]:
    registry = _load_json(REGISTRY_PATH, "registry") or {}
    report = _load_json(SCI_REPORT_PATH, "sci_report") or {}
    policy = _load_json(RISK_POLICY_PATH, "risk_policy") or {}

    models_list = []
    labels = {
        "onset_7d": "Onset 7-Day",
        "onset_14d": "Onset 14-Day",
        "break_7d": "Break 7-Day",
        "break_14d": "Break 14-Day",
    }
    for key in ["onset_7d", "onset_14d", "break_7d", "break_14d"]:
        meta = registry.get("models", {}).get(key, {})
        models_list.append({
            "key": key,
            "label": labels[key],
            "target": meta.get("target", key),
            "threshold": meta.get("threshold"),
            "feature_count": meta.get("feature_count", 34),
            "metrics_2024": meta.get("final_2024_metrics", {}),
        })

    return {
        "project_id": registry.get("project_id", "SIH26086"),
        "model_version": registry.get("model_version", "v1.0-final"),
        "base_model": registry.get("base_model", "XGBoost"),
        "validation_split": {
            "training_years": registry.get("training_years", "2009-2021"),
            "calibration_year": registry.get("calibration_year", 2022),
            "threshold_selection_year": registry.get("threshold_selection_year", 2023),
            "final_test_year": registry.get("final_test_year", 2024),
        },
        "calibration_method": registry.get("calibration_method", "isotonic_regression"),
        "models": models_list,
        "global_shap_importance": get_global_shap_importance(),
        "risk_policy": {
            "policy_version": policy.get("policy_version"),
            "alert_thresholds": policy.get("alert_thresholds"),
            "scientific_safety": policy.get("scientific_safety", []),
        },
        "latest_scientific_report": {
            "forecast_date": report.get("report_metadata", {}).get("forecast_date"),
            "coverage": report.get("coverage", {}),
            "calibration_summary": report.get("calibration_summary", {}),
            "risk_summary": report.get("risk_summary", {}),
            "scientific_limitations": report.get("scientific_interpretation", {}).get("scientific_limitations", []),
        },
        "rainfall_regression_metrics": {
            "status": "unavailable",
            "note": (
                "Existing frozen artifacts are binary classification models for onset/break probability "
                "(evaluated via ROC-AUC, PR-AUC, Brier, Precision, Recall, F1, Accuracy). "
                "MAE/RMSE/Bias apply to a dedicated block-level rainfall regression model, which is not yet trained in this checkpoint."
            ),
        },
        "reliability_note": (
            "Isotonic calibration artifacts are frozen from the 2022 out-of-sample split. "
            "End-of-season 2025-09-30 predictions sit in ZERO_REGION and are explicitly flagged rather than rescaled."
        ),
    }


def get_research_overview_payload(snapshot_date: str = "2025-06-27") -> Dict[str, Any]:
    snapshots = _load_json(MAP_SNAPSHOTS_PATH, "map_snapshots") or {}
    locs = _load_json(CLEAN_LOC_PATH, "clean_locs") or []
    report = _load_json(SCI_REPORT_PATH, "sci_report") or {}
    registry = _load_json(REGISTRY_PATH, "registry") or {}

    target = snapshot_date if snapshot_date in snapshots else (
        "2025-06-27" if "2025-06-27" in snapshots else next(iter(snapshots.keys()), "")
    )
    snap = snapshots.get(target, {})

    alert_counts = {"RED": 0, "ORANGE": 0, "YELLOW": 0, "GREEN": 0}
    onset_vals: List[float] = []
    break_vals: List[float] = []
    risk_vals: List[float] = []
    state_stats: Dict[str, Dict[str, Any]] = {}

    for loc in locs:
        row = snap.get(loc["block_id"])
        if not row:
            continue
        o7, _o14, b7, _b14, comb, lvl = row
        alert_counts[lvl] = alert_counts.get(lvl, 0) + 1
        onset_vals.append(float(o7))
        break_vals.append(float(b7))
        risk_vals.append(float(comb))

        st = loc["state"]
        bucket = state_stats.setdefault(
            st, {"state": st, "blocks": 0, "high_risk": 0, "onset_sum": 0.0, "break_sum": 0.0}
        )
        bucket["blocks"] += 1
        if lvl in ("RED", "ORANGE"):
            bucket["high_risk"] += 1
        bucket["onset_sum"] += float(o7)
        bucket["break_sum"] += float(b7)

    top_states = sorted(
        [
            {
                "state": v["state"],
                "blocks": v["blocks"],
                "high_risk_blocks": v["high_risk"],
                "mean_onset_7d_pct": round((v["onset_sum"] / max(1, v["blocks"])) * 100, 1),
                "mean_break_7d_pct": round((v["break_sum"] / max(1, v["blocks"])) * 100, 1),
            }
            for v in state_stats.values()
        ],
        key=lambda x: (x["high_risk_blocks"], x["mean_break_7d_pct"]),
        reverse=True,
    )[:12]

    n = max(1, len(onset_vals))
    return {
        "snapshot_date": target,
        "available_dates": sorted(snapshots.keys()),
        "total_mapped_locations": len(locs),
        "matched_forecast_blocks": len(onset_vals),
        "total_model_matrix_blocks": report.get("coverage", {}).get("unique_blocks", 7081),
        "total_forecast_rows": report.get("coverage", {}).get("forecast_rows", 863882),
        "alert_distribution": alert_counts,
        "summary_stats": {
            "mean_onset_7d_pct": round((sum(onset_vals) / n) * 100, 2),
            "max_onset_7d_pct": round(max(onset_vals, default=0.0) * 100, 2),
            "mean_break_7d_pct": round((sum(break_vals) / n) * 100, 2),
            "max_break_7d_pct": round(max(break_vals, default=0.0) * 100, 2),
            "mean_combined_risk_score": round(sum(risk_vals) / n, 4),
        },
        "top_risk_states": top_states,
        "model_version": registry.get("model_version", "v1.0-final"),
        "data_quality_warnings": [
            "block_id mismatch detected between clean_locations.json, block_mapping.json, and simplified GeoJSON polygons.",
            "2025-09-30 snapshot exhibits ZERO_REGION calibration warning across all 7,081 blocks.",
            "Global SHAP indicates seasonal features (monsoon_day, day_of_year) dominate raw model variance.",
        ],
    }


def get_spatial_blocks_paginated(
    date: str = "2025-06-27",
    state: Optional[str] = None,
    risk: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 25,
) -> Dict[str, Any]:
    snapshots = _load_json(MAP_SNAPSHOTS_PATH, "map_snapshots") or {}
    locs = _load_json(CLEAN_LOC_PATH, "clean_locs") or []
    target = date if date in snapshots else (
        "2025-06-27" if "2025-06-27" in snapshots else next(iter(snapshots.keys()), "")
    )
    snap = snapshots.get(target, {})

    q = search.strip().lower() if search else ""
    st_filter = state.strip().lower() if state else ""
    risk_filter = risk.strip().upper() if risk else ""

    rows: List[Dict[str, Any]] = []
    for loc in locs:
        if st_filter and loc["state"].lower() != st_filter:
            continue
        if q and not (
            q in loc["block"].lower()
            or q in loc["district"].lower()
            or q in loc["panchayat"].lower()
            or q in loc["block_id"].lower()
        ):
            continue
        vals = snap.get(loc["block_id"])
        if not vals:
            continue
        o7, o14, b7, b14, comb, lvl = vals
        if risk_filter and risk_filter != "ALL" and lvl != risk_filter:
            continue
        rows.append({
            "location_id": loc["id"],
            "block_id": loc["block_id"],
            "state": loc["state"],
            "district": loc["district"],
            "block": loc["block"],
            "panchayat": loc["panchayat"],
            "lat": loc["lat"],
            "lon": loc["lon"],
            "onset_7d_pct": round(o7 * 100, 1),
            "onset_14d_pct": round(o14 * 100, 1),
            "break_7d_pct": round(b7 * 100, 1),
            "break_14d_pct": round(b14 * 100, 1),
            "combined_risk_score": round(comb, 4),
            "alert_level": lvl,
        })

    rows.sort(key=lambda r: r["combined_risk_score"], reverse=True)
    total = len(rows)
    start = (page - 1) * page_size
    end = start + page_size

    return {
        "snapshot_date": target,
        "page": page,
        "page_size": page_size,
        "total": total,
        "total_pages": max(1, (total + page_size - 1) // page_size),
        "items": rows[start:end],
    }


def get_uncertainty_payload() -> Dict[str, Any]:
    report = _load_json(SCI_REPORT_PATH, "sci_report") or {}
    snapshots = _load_json(MAP_SNAPSHOTS_PATH, "map_snapshots") or {}
    snapshot_breakdown = []
    for dt_key in sorted(snapshots.keys()):
        snap = snapshots[dt_key]
        counts = {"RED": 0, "ORANGE": 0, "YELLOW": 0, "GREEN": 0}
        zero_both = 0
        for vals in snap.values():
            o7, _o14, b7, _b14, _comb, lvl = vals
            counts[lvl] = counts.get(lvl, 0) + 1
            if o7 == 0 and b7 == 0:
                zero_both += 1
        total = max(1, len(snap))
        snapshot_breakdown.append({
            "date": dt_key,
            "blocks": len(snap),
            "zero_probability_share_pct": round((zero_both / total) * 100, 1),
            "alert_counts": counts,
            "calibration_note": (
                "ZERO_REGION warning — probabilities collapse to 0 at monsoon retreat."
                if zero_both / total > 0.9
                else "Active probability spread across calibrated decision thresholds."
            ),
        })

    return {
        "report_calibration_summary": report.get("calibration_summary", {}),
        "report_confidence_levels": report.get("risk_summary", {}).get("confidence_levels", {}),
        "snapshot_uncertainty_comparison": snapshot_breakdown,
        "scientific_limitations": report.get("scientific_interpretation", {}).get("scientific_limitations", []),
    }


def get_data_quality_payload() -> Dict[str, Any]:
    locs = _load_json(CLEAN_LOC_PATH, "clean_locs") or []
    bm = _load_json(BLOCK_MAPPING_PATH, "block_mapping") or {}
    snapshots = _load_json(MAP_SNAPSHOTS_PATH, "map_snapshots") or {}
    report = _load_json(SCI_REPORT_PATH, "sci_report") or {}

    loc_ids = {it["block_id"] for it in locs}
    sample_snap = snapshots.get("2025-06-27", {})
    matched_in_snap = len(loc_ids & set(sample_snap.keys()))

    # Sample mismatch check between clean_locations.json and block_mapping.json
    sample_comparisons = []
    mismatches = 0
    for it in locs[:25]:
        bid = it["block_id"]
        bm_row = bm.get(bid)
        is_match = bool(
            bm_row
            and bm_row.get("state", "").lower() == it["state"].lower()
            and bm_row.get("district", "").lower() == it["district"].lower()
        )
        if not is_match:
            mismatches += 1
        if len(sample_comparisons) < 8:
            sample_comparisons.append({
                "block_id": bid,
                "clean_locations": f"{it['block']}, {it['district']}, {it['state']}",
                "block_mapping": (
                    f"{bm_row.get('block_name')}, {bm_row.get('district')}, {bm_row.get('state')}"
                    if bm_row
                    else "Missing"
                ),
                "aligned": is_match,
            })

    return {
        "datasets": [
            {
                "name": "clean_locations.json (App Hierarchy)",
                "rows": len(locs),
                "states": len({it["state"] for it in locs}),
                "districts": len({(it["state"], it["district"]) for it in locs}),
                "status": "Active",
            },
            {
                "name": "block_mapping.json (Model Reference)",
                "rows": len(bm),
                "states": len({v["state"] for v in bm.values()}) if bm else 0,
                "districts": len({(v["state"], v["district"]) for v in bm.values()}) if bm else 0,
                "status": "Misaligned IDs",
            },
            {
                "name": "risk_alert_forecast_2025-09-30.parquet",
                "rows": report.get("coverage", {}).get("forecast_rows", 863882),
                "blocks": report.get("coverage", {}).get("unique_blocks", 7081),
                "dates": report.get("coverage", {}).get("unique_dates", 122),
                "status": "Retained (Frozen)",
            },
            {
                "name": "block_forecast_map_simplified_2025-09-30.geojson",
                "rows": 7081,
                "size_mb": 34.9,
                "status": "Needs LGD Reconciliation",
            },
        ],
        "coverage": {
            "mapped_locations_matched_in_snapshot": matched_in_snap,
            "mapped_locations_total": len(locs),
            "unmatched_location_ids": len(locs) - matched_in_snap,
            "snapshot_dates_available": sorted(snapshots.keys()),
        },
        "critical_findings": [
            {
                "severity": "HIGH",
                "title": "block_id Identifier Misalignment",
                "description": (
                    f"{mismatches}/25 sampled block_ids differ in state/district between clean_locations.json "
                    "and block_mapping.json. Do not join raw GeoJSON polygons to app location names until reconciled against official LGD codes."
                ),
            },
            {
                "severity": "HIGH",
                "title": "End-of-Season Calibration Collapse (2025-09-30)",
                "description": "All 7,081 blocks report 0.0% onset/break probability with ZERO_REGION warning on 2025-09-30.",
            },
            {
                "severity": "MEDIUM",
                "title": "Static Teleconnection Inputs in Live Mode",
                "description": "Live inference fetches real-time precipitation, humidity, wind, and pressure from Open-Meteo/MET Norway, while global indices (ENSO ONI, IOD DMI, MJO RMM) currently use static reference baselines.",
            },
            {
                "severity": "MEDIUM",
                "title": "Training Scripts Absent in Checkout",
                "description": "scripts/ and notebooks/ folders are empty; frozen model & calibrator JSON artifacts remain intact and validated.",
            },
        ],
        "id_alignment_samples": sample_comparisons,
    }
