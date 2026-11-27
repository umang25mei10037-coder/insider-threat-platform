from sqlalchemy import Column, Integer, String, ForeignKey
from . import Base

class AlertReason(Base):
    __tablename__ = "alert_reasons"

    id = Column(Integer, primary_key=True, index=True)
    alert_id = Column(Integer, ForeignKey("alerts.id"), nullable=False)
    reason = Column(String, nullable=False)
