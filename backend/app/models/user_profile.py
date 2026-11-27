from sqlalchemy import Column, Integer, Float, Boolean, DateTime, func
from . import Base

class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True, nullable=False)
    avg_files_per_day = Column(Float, default=0.0)
    avg_login_hour = Column(Float, default=0.0)
    avg_sensitive_files = Column(Integer, default=0)
    avg_data_transfer_mb = Column(Float, default=0.0)
    avg_usb_usage = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
