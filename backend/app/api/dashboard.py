from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..schemas.dashboard import DashboardSummary
from ..models.user import User
from ..models.activity import Activity
from ..models.alert import Alert
from ..database import get_db
import sqlalchemy as sa

router = APIRouter()

@router.get("/summary", response_model=DashboardSummary)
def get_dashboard_summary(db: Session = Depends(get_db)):
    total_users = db.query(sa.func.count(User.id)).scalar()
    active_alerts = db.query(sa.func.count(Alert.id)).filter(Alert.is_reviewed == False).scalar()
    critical_alerts = db.query(sa.func.count(Alert.id)).filter(Alert.severity == "critical").scalar()
    high_risk_users = (
        db.query(User.id)
        .join(Alert, Alert.user_id == User.id)
        .filter(Alert.severity.in_(["high", "critical"]))
        .distinct()
        .count()
    )
    recent_alerts = (
        db.query(Alert)
        .order_by(Alert.created_at.desc())
        .limit(5)
        .all()
    )
    return DashboardSummary(
        total_users=total_users,
        active_alerts=active_alerts,
        critical_alerts=critical_alerts,
        high_risk_users=high_risk_users,
        recent_alerts=recent_alerts,
    )
