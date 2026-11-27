from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import os
from ..schemas.detection import DetectionStatus
from ..models.alert import Alert
from ..database import get_db

router = APIRouter()

@router.get("/status", response_model=DetectionStatus)
def get_detection_status(db: Session = Depends(get_db)):
    # Simple health check – ensure model file exists
    model_path = os.path.join(os.path.dirname(__file__), "..", "..", "models", "isolation_forest.joblib")
    model_exists = os.path.isfile(model_path)
    total_alerts = db.query(Alert).count()
    return DetectionStatus(model_online=model_exists, total_alerts=total_alerts)
