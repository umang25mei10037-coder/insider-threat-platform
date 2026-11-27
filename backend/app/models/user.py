from sqlalchemy import Column, Integer, String, Boolean, DateTime, func
from . import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    is_admin = Column(Boolean, default=False)
    department = Column(String, default="Engineering", nullable=True)
    role = Column(String, default="Staff", nullable=True)
    # ROLE_ADMIN, ROLE_SOC_ANALYST, ROLE_EMPLOYEE
    user_type = Column(String, default="ROLE_EMPLOYEE", nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
