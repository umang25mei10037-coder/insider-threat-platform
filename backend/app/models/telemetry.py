from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, func
from . import Base

class TelemetryEvent(Base):
    __tablename__ = "telemetry_events"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, index=True, nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    username = Column(String, index=True, nullable=False)
    event_type = Column(String, index=True, nullable=False)  # LOGIN, LOGOUT, PAGE_VIEW, FILE_ACCESS, FILE_DOWNLOAD, FILE_UPLOAD, SENSITIVE_RESOURCE_ACCESS, API_ACCESS, FAILED_LOGIN, PERMISSION_CHANGE, DATA_EXPORT, SESSION_TIMEOUT
    resource = Column(String, nullable=True)
    resource_type = Column(String, nullable=True)
    sensitivity = Column(String, default="low", nullable=True)  # low, medium, high, critical
    action = Column(String, nullable=True)  # read, write, execute, download, upload, export, login, logout
    risk_score = Column(Float, default=0.0)
    metadata_json = Column(Text, nullable=True)
    source = Column(String, default="LIVE", nullable=False)  # LIVE or SIMULATION
    timestamp = Column(DateTime(timezone=True), default=func.now(), index=True, nullable=False)
