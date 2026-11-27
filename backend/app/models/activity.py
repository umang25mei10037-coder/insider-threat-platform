from sqlalchemy import Column, Integer, String, DateTime, Float, Boolean, func
from . import Base

class Activity(Base):
    __tablename__ = "activities"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True, nullable=False)
    event_type = Column(String, nullable=False)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
    details = Column(String)
    risk_score = Column(Float, default=0.0)
