from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, func
from . import Base

class AIReport(Base):
    __tablename__ = "ai_reports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    username = Column(String, index=True, nullable=False)
    risk_score = Column(Float, nullable=False)
    severity = Column(String, nullable=False)
    executive_summary = Column(Text, nullable=False)
    content_json = Column(Text, nullable=False)
    generated_at = Column(DateTime(timezone=True), default=func.now(), nullable=False)
