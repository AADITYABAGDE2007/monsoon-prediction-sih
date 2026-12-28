import json
import os
from fastapi import APIRouter
from ..services.model_service import model_service, FEATURES

router = APIRouter()

_REGISTRY_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "../../models/final_model_registry.json")
)


@router.get("/model-info")
def model_info():
    registry = {}
    if os.path.exists(_REGISTRY_PATH):
        try:
            with open(_REGISTRY_PATH, "r", encoding="utf-8") as f:
                registry = json.load(f)
        except Exception as e:
            print(f"[model_info] Could not read registry: {e}")

    models_summary = []
    reg_models = registry.get("models", {})
    labels = {
        "onset_7d": "Onset 7-Day",
        "onset_14d": "Onset 14-Day",
        "break_7d": "Break 7-Day",
        "break_14d": "Break 14-Day",
    }
    for key in ["onset_7d", "onset_14d", "break_7d", "break_14d"]:
        meta = reg_models.get(key, {})
        models_summary.append({
            "key": key,
            "label": labels[key],
            "target": meta.get("target", key),
            "threshold": meta.get("threshold", model_service.thresholds.get(key)),
            "metrics_2024": meta.get("final_2024_metrics", {}),
        })

    return {
        "project": registry.get("project", "Hyperlocal Monsoon Onset & Break Prediction System"),
        "project_id": registry.get("project_id", "SIH26086"),
        "models": ["Onset 7-Day", "Onset 14-Day", "Break 7-Day", "Break 14-Day"],
        "models_loaded": model_service.models_loaded,
        "feature_count": len(FEATURES),
        "features": FEATURES,
        "training_years": registry.get("training_years", "2009-2021"),
        "calibration_year": registry.get("calibration_year", 2022),
        "threshold_selection_year": registry.get("threshold_selection_year", 2023),
        "final_test_year": registry.get("final_test_year", 2024),
        "calibration_method": "Isotonic regression",
        "thresholds": model_service.thresholds,
        "model_version": registry.get("model_version", "v1.0-final"),
        "registry_models": models_summary,
    }
