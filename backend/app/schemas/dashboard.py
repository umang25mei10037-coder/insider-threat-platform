from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class AlertSummary(BaseModel):
    id: int
    user_id: Optional[int]
    risk_score: float
    severity: str
    description: Optional[str]
    created_at: datetime
    is_reviewed: bool

    class Config:
        from_attributes = True

class DashboardSummary(BaseModel):
    total_users: int
    active_alerts: int
    critical_alerts: int
    high_risk_users: int
    recent_alerts: List[AlertSummary]

    class Config:
        from_attributes = True
