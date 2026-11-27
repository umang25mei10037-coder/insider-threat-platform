from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class SimulationEvent(BaseModel):
    step: int
    event_type: str
    description: str
    risk_score: float
    timestamp: datetime

    class Config:
        from_attributes = True


class SimulationState(BaseModel):
    is_running: bool = False
    current_step: int = 0
    total_steps: int = 6
    risk_score: float = 0.0
    target_user: str = "U102"
    events: List[SimulationEvent] = []
    started_at: Optional[datetime] = None

    class Config:
        from_attributes = True
