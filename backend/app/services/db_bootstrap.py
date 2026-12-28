import json
import os
from sqlalchemy.orm import Session
from ..database import Base, engine, SessionLocal
from ..models import (
    Role,
    Location,
    State,
    District,
    Block,
    Village,
    MLModelVersion,
    PredictionEvaluation,
)

BASE_DIR = os.path.dirname(os.path.dirname(__file__))
CLEAN_LOC_PATH = os.path.join(BASE_DIR, "clean_locations.json")
REGISTRY_PATH = os.path.abspath(os.path.join(BASE_DIR, "..", "models", "final_model_registry.json"))


def init_db() -> None:
    """Idempotently creates tables and seeds reference metadata without destroying user data."""
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()
    try:
        _seed_roles(db)
        _seed_locations(db)
        _seed_model_registry(db)
    except Exception as e:
        db.rollback()
        print(f"[db_bootstrap] Warning during idempotent seed: {e}")
    finally:
        db.close()


def _seed_roles(db: Session) -> None:
    defaults = [
        ("farmer", "Farmer user accessing hyperlocal forecasts, advisories, and alerts."),
        ("researcher", "Researcher / Government analyst accessing spatial intelligence and evaluation metrics."),
        ("admin", "Platform administrator with audit and alert dispatch privileges."),
    ]
    for name, desc in defaults:
        if not db.query(Role).filter(Role.name == name).first():
            db.add(Role(name=name, description=desc))
    db.commit()


def _seed_locations(db: Session) -> None:
    if not os.path.exists(CLEAN_LOC_PATH):
        return

    with open(CLEAN_LOC_PATH, "r", encoding="utf-8") as f:
        items = json.load(f)

    # Seed legacy locations table if empty
    if db.query(Location.id).count() == 0:
        db.bulk_insert_mappings(
            Location,
            [
                {
                    "id": int(it["id"]),
                    "state": it["state"],
                    "district": it["district"],
                    "block": it["block"],
                    "panchayat": it["panchayat"],
                    "block_id": it["block_id"],
                    "lat": float(it["lat"]),
                    "lon": float(it["lon"]),
                }
                for it in items
            ],
        )
        db.commit()

    # Seed normalized states -> districts -> blocks -> villages if empty
    if db.query(Block.id).count() > 0:
        return

    state_map: dict[str, int] = {}
    district_map: dict[tuple[int, str], int] = {}

    for st_name in sorted({it["state"] for it in items}):
        st = State(name=st_name)
        db.add(st)
        db.flush()
        state_map[st_name] = st.id

    for st_name, dist_name in sorted({(it["state"], it["district"]) for it in items}):
        d = District(state_id=state_map[st_name], name=dist_name)
        db.add(d)
        db.flush()
        district_map[(state_map[st_name], dist_name)] = d.id

    seen_blocks: dict[str, int] = {}
    for it in items:
        bcode = it["block_id"]
        if bcode not in seen_blocks:
            st_id = state_map[it["state"]]
            dist_id = district_map[(st_id, it["district"])]
            blk = Block(
                district_id=dist_id,
                block_code=bcode,
                name=it["block"],
                latitude=float(it["lat"]),
                longitude=float(it["lon"]),
                source_dataset="clean_locations.json",
            )
            db.add(blk)
            db.flush()
            seen_blocks[bcode] = blk.id

        db.add(
            Village(
                block_id=seen_blocks[bcode],
                name=it["panchayat"],
                latitude=float(it["lat"]),
                longitude=float(it["lon"]),
                legacy_location_id=int(it["id"]),
            )
        )

    db.commit()


def _seed_model_registry(db: Session) -> None:
    if not os.path.exists(REGISTRY_PATH):
        return

    with open(REGISTRY_PATH, "r", encoding="utf-8") as f:
        registry = json.load(f)

    ver_tag = registry.get("model_version", "v1.0-final")
    train_years = registry.get("training_years", "2009-2021")
    cal_year = registry.get("calibration_year", 2022)
    thr_year = registry.get("threshold_selection_year", 2023)
    test_year = registry.get("final_test_year", 2024)

    for key, meta in registry.get("models", {}).items():
        mv = db.query(MLModelVersion).filter(MLModelVersion.model_key == key).first()
        if not mv:
            mv = MLModelVersion(
                model_key=key,
                version_tag=ver_tag,
                base_algorithm=registry.get("base_model", "XGBoost"),
                training_period=train_years,
                calibration_year=cal_year,
                threshold_year=thr_year,
                test_year=test_year,
                decision_threshold=float(meta.get("threshold", 0.2)),
                feature_count=int(meta.get("feature_count", 34)),
                status="active",
            )
            db.add(mv)
            db.flush()

        metrics = meta.get("final_2024_metrics", {})
        if metrics and not (
            db.query(PredictionEvaluation)
            .filter(
                PredictionEvaluation.model_version_id == mv.id,
                PredictionEvaluation.evaluation_year == int(test_year),
            )
            .first()
        ):
            db.add(
                PredictionEvaluation(
                    model_version_id=mv.id,
                    evaluation_year=int(test_year),
                    roc_auc=metrics.get("roc_auc"),
                    pr_auc=metrics.get("pr_auc"),
                    brier_score=metrics.get("brier_score"),
                    precision=metrics.get("precision"),
                    recall=metrics.get("recall"),
                    f1_score=metrics.get("f1"),
                    accuracy=metrics.get("accuracy"),
                    notes="Chronological hold-out evaluation from final_model_registry.json (frozen isotonic calibrator).",
                )
            )
    db.commit()
