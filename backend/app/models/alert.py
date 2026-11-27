from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, func
from . import Base

class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    risk_score = Column(Float, nullable=False)
    severity = Column(String, nullable=False)  # low, medium, high, critical
    description = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    is_reviewed = Column(Boolean, default=False)
