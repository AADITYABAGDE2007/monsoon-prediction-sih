from fastapi import APIRouter, Depends, HTTPException
from ..models import User
from ..schemas import PredictionFeatures, BatchPredictionRequest
from ..security import require_roles
from ..services.model_service import model_service

router = APIRouter()


@router.post("/predict")
def predict_single(features: PredictionFeatures):
    if not model_service.models_loaded:
        raise HTTPException(status_code=503, detail="Models not loaded")
    try:
        return model_service.predict_all(features.model_dump())
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid feature payload for prediction.")


@router.post("/predict/batch")
def predict_batch(
    request: BatchPredictionRequest,
    _user: User = Depends(require_roles("researcher", "admin")),
):
    if not model_service.models_loaded:
        raise HTTPException(status_code=503, detail="Models not loaded")
    if len(request.block_ids) != len(request.features):
        raise HTTPException(status_code=400, detail="block_ids and features lengths must match.")
    if len(request.features) > 500:
        raise HTTPException(status_code=400, detail="Maximum batch size is 500 blocks per request.")
    try:
        features_list = [f.model_dump() for f in request.features]
        batch_preds = model_service.predict_batch(features_list)
        results = [
            {"block_id": block_id, "predictions": preds}
            for block_id, preds in zip(request.block_ids, batch_preds)
        ]
        return {"batch_results": results}
    except Exception:
        raise HTTPException(status_code=400, detail="Batch prediction failed due to invalid input.")
