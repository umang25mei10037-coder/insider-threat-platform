from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ActivityRead(BaseModel):
    id: int
    user_id: int
    event_type: str
    timestamp: datetime
    details: Optional[str]
    risk_score: float

    class Config:
        from_attributes = True
