from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from ..schemas.alert import AlertSummary, AlertUpdate
from ..models.alert import Alert
from ..models.alert_reason import AlertReason
from ..database import get_db

router = APIRouter()

@router.get("/", response_model=List[AlertSummary])
def list_alerts(db: Session = Depends(get_db)):
    alerts = db.query(Alert).order_by(Alert.created_at.desc()).all()
    return alerts

@router.get("/{alert_id}", response_model=AlertSummary)
def get_alert(alert_id: int, db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return alert

@router.patch("/{alert_id}", response_model=AlertSummary)
def update_alert(alert_id: int, payload: AlertUpdate, db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    if payload.is_reviewed is not None:
        alert.is_reviewed = payload.is_reviewed
    if payload.severity:
        alert.severity = payload.severity
    db.commit()
    db.refresh(alert)
    return alert
