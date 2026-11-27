from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, func
from . import Base

class RiskSnapshot(Base):
    __tablename__ = "risk_snapshots"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    username = Column(String, index=True, nullable=False)
    risk_score = Column(Float, nullable=False)
    severity = Column(String, nullable=False)  # LOW, MEDIUM, HIGH, CRITICAL
    anomaly_score = Column(Float, default=0.0)
    behavioral_drift = Column(Float, default=0.0)
    factors_json = Column(Text, nullable=True)
    timestamp = Column(DateTime(timezone=True), default=func.now(), index=True, nullable=False)
