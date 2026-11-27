from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime


class ReportUserRisk(BaseModel):
    user_id: int
    username: str
    risk_score: float
    alert_count: int


class RiskDistribution(BaseModel):
    low: int = 0
    medium: int = 0
    high: int = 0
    critical: int = 0


class ReportSummary(BaseModel):
    generated_at: datetime
    total_users: int
    total_alerts: int
    total_activities: int
    risk_distribution: RiskDistribution
    top_risk_users: List[ReportUserRisk]
    alerts_by_severity: Dict[str, int]
    model_online: bool

    class Config:
        from_attributes = True
