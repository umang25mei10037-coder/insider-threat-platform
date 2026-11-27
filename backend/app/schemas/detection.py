from pydantic import BaseModel

class DetectionStatus(BaseModel):
    model_online: bool
    total_alerts: int

    class Config:
        from_attributes = True
