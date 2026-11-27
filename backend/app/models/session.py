from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, func
from . import Base

class UserSession(Base):
    __tablename__ = "user_sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    username = Column(String, index=True, nullable=False)
    login_time = Column(DateTime(timezone=True), default=func.now(), nullable=False)
    logout_time = Column(DateTime(timezone=True), nullable=True)
    last_activity = Column(DateTime(timezone=True), default=func.now(), nullable=False)
    duration_seconds = Column(Float, default=0.0)
    ip_address = Column(String, default="127.0.0.1", nullable=True)
    user_agent = Column(String, default="SentinelSDK/1.0", nullable=True)
    status = Column(String, default="active", nullable=False)  # active, closed, timed_out
