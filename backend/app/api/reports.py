from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime
import os

from ..schemas.report import ReportSummary, ReportUserRisk, RiskDistribution
from ..models.user import User
from ..models.alert import Alert
from ..models.activity import Activity
from ..database import get_db

router = APIRouter()


@router.get("/summary", response_model=ReportSummary)
def get_report_summary(db: Session = Depends(get_db)):
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_alerts = db.query(func.count(Alert.id)).scalar() or 0
    total_activities = db.query(func.count(Activity.id)).scalar() or 0

    # Alerts by severity
    severity_rows = (
        db.query(Alert.severity, func.count(Alert.id))
        .group_by(Alert.severity)
        .all()
    )
    alerts_by_severity = {row[0]: row[1] for row in severity_rows}

    # Risk distribution (based on alert risk scores)
    risk_dist = RiskDistribution()
    all_alerts = db.query(Alert).all()
    for a in all_alerts:
        if a.risk_score < 30:
            risk_dist.low += 1
        elif a.risk_score < 60:
            risk_dist.medium += 1
        elif a.risk_score < 80:
            risk_dist.high += 1
        else:
            risk_dist.critical += 1

    # Top risk users — find users with highest max alert risk
    top_users_q = (
        db.query(
            User.id,
            User.username,
            func.max(Alert.risk_score).label("max_risk"),
            func.count(Alert.id).label("alert_count"),
        )
        .join(Alert, Alert.user_id == User.id)
        .group_by(User.id, User.username)
        .order_by(func.max(Alert.risk_score).desc())
        .limit(5)
        .all()
    )
    top_risk_users = [
        ReportUserRisk(
            user_id=row[0],
            username=row[1],
            risk_score=row[2] or 0,
            alert_count=row[3],
        )
        for row in top_users_q
    ]

    model_path = os.path.join(
        os.path.dirname(__file__), "..", "..", "models", "isolation_forest.joblib"
    )
    model_online = os.path.isfile(model_path)

    return ReportSummary(
        generated_at=datetime.utcnow(),
        total_users=total_users,
        total_alerts=total_alerts,
        total_activities=total_activities,
        risk_distribution=risk_dist,
        top_risk_users=top_risk_users,
        alerts_by_severity=alerts_by_severity,
        model_online=model_online,
    )
