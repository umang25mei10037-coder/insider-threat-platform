from datetime import datetime
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

class UserListItem(BaseModel):
    id: int
    username: str
    email: str
    is_active: bool
    is_admin: bool
    department: Optional[str] = "Engineering"
    role: Optional[str] = "Staff"

    class Config:
        from_attributes = True

class UserRead(UserListItem):
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

class UserProfileDetails(BaseModel):
    avg_files_per_day: float
    avg_login_hour: float
    avg_sensitive_files: int
    avg_data_transfer_mb: float
    avg_usb_usage: bool

class UserRiskDetails(BaseModel):
    current_score: float
    severity: str
    anomaly_score: float
    behavioral_drift: float
    last_assessed: Optional[str] = None

class UserBaselineDetails(BaseModel):
    typical_login_time: str
    typical_files_day: int
    typical_transfer_mb: int
    typical_sensitive_files: int
    current_files_today: int
    current_transfer_today: int
    current_login_time: str
    current_sensitive_files: int

class UserProfileResponse(BaseModel):
    user: Dict[str, Any]
    profile: Dict[str, Any]
    risk: Dict[str, Any]
    baseline: Dict[str, Any]
    recent_activity: List[Dict[str, Any]]
    alerts: List[Dict[str, Any]]
    sessions: List[Dict[str, Any]]
    risk_factors: List[str]
