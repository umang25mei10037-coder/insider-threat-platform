from pydantic import BaseModel
from typing import Optional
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

class AlertUpdate(BaseModel):
    is_reviewed: Optional[bool] = None
    severity: Optional[str] = None

    class Config:
        from_attributes = True
