from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime

class TelemetryEventCreate(BaseModel):
    user_id: str = Field(..., description="Canonical user identifier (e.g. U102)")
    session_id: Optional[str] = Field(None, description="UUID session identifier")
    event_type: str = Field(..., description="LOGIN, LOGOUT, PAGE_VIEW, FILE_ACCESS, FILE_DOWNLOAD, SENSITIVE_RESOURCE_ACCESS, etc.")
    timestamp: Optional[datetime] = Field(default_factory=datetime.utcnow)
    resource: Optional[str] = Field(None, description="Target document, page, or API endpoint")
    resource_type: Optional[str] = Field(None, description="document, route, api, hardware")
    sensitivity: Optional[str] = Field("low", description="low, medium, high, critical")
    action: Optional[str] = Field(None, description="read, download, write, execute, export")
    metadata: Optional[Dict[str, Any]] = Field(default_factory=dict)

class TelemetryBatchCreate(BaseModel):
    events: List[TelemetryEventCreate]

class SessionLoginRequest(BaseModel):
    user_id: str
    session_id: Optional[str] = None
    ip_address: Optional[str] = "127.0.0.1"
    user_agent: Optional[str] = "SentinelSDK/1.0"
    timestamp: Optional[datetime] = None
    metadata: Optional[Dict[str, Any]] = None

class SessionLogoutRequest(BaseModel):
    user_id: str
    session_id: Optional[str] = None
    timestamp: Optional[datetime] = None

class TelemetryProcessResult(BaseModel):
    status: str
    event_id: Optional[int] = None
    user_id: str
    session_id: Optional[str] = None
    risk_score: float
    severity: str
    anomaly_score: float
    behavioral_drift: float
    alert_generated: bool
    alert_details: Optional[Dict[str, Any]] = None
    reasons: List[str] = []
