from fastapi import APIRouter, HTTPException, Query
import pandas as pd
import numpy as np
import os
import json
import xgboost as xgb
from datetime import datetime
from ..services.model_service import model_service, FEATURES
from ..services.weather_sync import fetch_live_atmospheric_data
from ..services.live_inference import build_features_from_weather

router = APIRouter()

# Load lightweight locations metadata
_LOC_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "clean_locations.json")
with open(_LOC_PATH, "r", encoding="utf-8") as f:
    _LOCATIONS = json.load(f)
_LOC_BY_BLOCK = {item["block_id"]: item for item in _LOCATIONS}
_LOC_BY_ID = {str(item["id"]): item for item in _LOCATIONS}


@router.get("/block/{block_id}/explainability")
async def get_explainability(
    block_id: str,
    model: str = Query("onset_7d", description="Model to explain: onset_7d, onset_14d, break_7d, break_14d"),
    location_id: str = Query(None, description="Optional location_id override"),
):
    loc = None
    if location_id and location_id in _LOC_BY_ID:
        loc = _LOC_BY_ID[location_id]
    elif block_id in _LOC_BY_BLOCK:
        loc = _LOC_BY_BLOCK[block_id]
    else:
        loc = _LOCATIONS[0]

    # Fetch live atmospheric data and build the exact 34-feature vector
    weather_data = await fetch_live_atmospheric_data(loc["lat"], loc["lon"])
    feature_vector = build_features_from_weather(weather_data)

    if not model_service.models_loaded:
        model_service.load_artifacts()

    if model not in model_service.models:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid model requested. Available: {list(model_service.models.keys())}",
        )

    feature_df = pd.DataFrame([feature_vector], columns=FEATURES)
    dmat = xgb.DMatrix(feature_df)
    booster = model_service.models[model]

    raw_margin = booster.predict(dmat, output_margin=True)[0]
    all_preds = model_service.predict_all(feature_vector)
    calibrated_prob = all_preds[model]["calibrated_score"]

    # Native XGBoost TreeExplainer SHAP contributions
    contribs = booster.predict(dmat, pred_contribs=True)[0]
    shap_values = contribs[:-1]
    base_value = contribs[-1]
    shap_sum = float(np.sum(shap_values) + base_value)

    explanation = []
    for i, feature_name in enumerate(FEATURES):
        explanation.append({
            "feature": feature_name,
            "value": float(feature_vector[feature_name]),
            "contribution": float(shap_values[i]),
        })

    explanation.sort(key=lambda x: x["contribution"], reverse=True)
    positive_contributors = [x for x in explanation if x["contribution"] > 0]
    negative_contributors = [x for x in explanation if x["contribution"] < 0][::-1]

    return {
        "block_id": loc["block_id"],
        "location": loc,
        "forecast_date": datetime.now().strftime("%Y-%m-%d"),
        "model_name": model,
        "raw_score": float(raw_margin),
        "shap_sum_validation": shap_sum,
        "calibrated_probability": calibrated_prob,
        "base_value": float(base_value),
        "explanation_status": "SUCCESS",
        "model_version": "xgboost-frozen-v1.0-calibrated",
        "data_source": weather_data.get("source"),
        "contributions": explanation,
        "positive_contributors": positive_contributors,
        "negative_contributors": negative_contributors,
    }
