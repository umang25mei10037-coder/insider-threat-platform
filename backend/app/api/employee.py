"""
Employee-specific API routes.

All endpoints derive the authenticated employee identity from the JWT token.
Employees can only access their own data.
"""

import asyncio
import uuid
import logging
from datetime import datetime
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from ..database import get_db
from ..models.user import User
from ..models.activity import Activity
from ..models.telemetry import TelemetryEvent
from ..models.session import UserSession
from ..api.auth import get_current_user, require_employee
from ..schemas.telemetry import TelemetryEventCreate, TelemetryProcessResult
from ..services.telemetry_service import telemetry_service
from ..services.websocket_manager import ws_manager

logger = logging.getLogger("sentinel.api.employee")
router = APIRouter()

# ── Documents data (matches frontend) ──────────────────────────────────
EMPLOYEE_DOCUMENTS = [
    {
        "id": "doc-1",
        "name": "Company_Holiday_Schedule_2026.pdf",
        "category": "Human Resources",
        "type": "PDF",
        "sensitivity": "low",
        "size": "142 KB",
        "size_mb": 0.14,
        "description": "Corporate holiday and PTO schedule.",
        "updated": "3 days ago",
    },
    {
        "id": "doc-2",
        "name": "Q3_Marketing_Strategy_Brief.docx",
        "category": "Marketing",
        "type": "DOCX",
        "sensitivity": "low",
        "size": "850 KB",
        "size_mb": 0.85,
        "description": "Quarterly brand outreach roadmap.",
        "updated": "1 week ago",
    },
    {
        "id": "doc-3",
        "name": "IT_Security_Acceptable_Use_Policy.pdf",
        "category": "Security & Compliance",
        "type": "PDF",
        "sensitivity": "medium",
        "size": "2.1 MB",
        "size_mb": 2.1,
        "description": "Workstation acceptable use guidelines.",
        "updated": "2 weeks ago",
    },
    {
        "id": "doc-4",
        "name": "Customer_Financial_Ledger_Q4.xlsx",
        "category": "Finance",
        "type": "XLSX",
        "sensitivity": "high",
        "size": "48.5 MB",
        "size_mb": 48.5,
        "description": "Customer transactional ledgers.",
        "updated": "Yesterday",
    },
    {
        "id": "doc-5",
        "name": "Project_Zenith_Classified_Blueprints.docx",
        "category": "R&D / Defense",
        "type": "DOCX",
        "sensitivity": "critical",
        "size": "128 MB",
        "size_mb": 128.0,
        "description": "Proprietary algorithm specs and blueprints.",
        "updated": "Today",
    },
    {
        "id": "doc-6",
        "name": "Master_Employee_Payroll_and_SSN_Archive.csv",
        "category": "HR / Legal",
        "type": "CSV",
        "sensitivity": "critical",
        "size": "15.2 MB",
        "size_mb": 15.2,
        "description": "Executive salaries and personal records.",
        "updated": "5 hours ago",
    },
]


@router.get("/profile")
def get_employee_profile(user: User = Depends(require_employee)):
    """Return the authenticated employee's own profile. Identity from token only."""
    return {
        "employee_id": user.username,
        "name": user.username,
        "email": user.email,
        "department": user.department or "Engineering",
        "role": user.role or "Staff",
        "user_type": user.user_type,
        "is_active": user.is_active,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }


@router.get("/activity")
def get_employee_activity(
    limit: int = 50,
    user: User = Depends(require_employee),
    db: Session = Depends(get_db),
):
    """Return the authenticated employee's own activity. No access to other employees."""
    events = (
        db.query(TelemetryEvent)
        .filter(TelemetryEvent.user_id == user.id)
        .order_by(TelemetryEvent.timestamp.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": e.id,
            "event_type": e.event_type,
            "resource": e.resource,
            "action": e.action,
            "timestamp": e.timestamp.isoformat() if e.timestamp else None,
        }
        for e in events
    ]


@router.get("/documents")
def get_employee_documents(user: User = Depends(require_employee)):
    """Return available documents for the employee portal."""
    return EMPLOYEE_DOCUMENTS


EMPLOYEE_RESOURCES = [
    {
        "id": "res-1",
        "title": "Corporate Wiki & Confluence",
        "category": "Documentation",
        "description": "Company policies, technical architecture docs, and onboarding guides.",
        "icon": "book",
        "url": "https://wiki.corp.internal",
        "badge": "Internal",
    },
    {
        "id": "res-2",
        "title": "GitLab Enterprise",
        "category": "Development",
        "description": "Source code repositories, merge requests, and CI/CD pipelines.",
        "icon": "code",
        "url": "https://git.corp.internal",
        "badge": "Dev / Eng",
    },
    {
        "id": "res-3",
        "title": "JIRA Service Management",
        "category": "Operations",
        "description": "Issue tracking, IT requests, and project sprint boards.",
        "icon": "check-square",
        "url": "https://jira.corp.internal",
        "badge": "Productivity",
    },
    {
        "id": "res-4",
        "title": "Enterprise Cloud Storage",
        "category": "Storage",
        "description": "Secure encrypted cloud storage for team assets and backups.",
        "icon": "cloud",
        "url": "https://drive.corp.internal",
        "badge": "Encrypted",
    },
    {
        "id": "res-5",
        "title": "IT Helpdesk & Support",
        "category": "Support",
        "description": "Submit hardware tickets, access requests, and password resets.",
        "icon": "life-buoy",
        "url": "https://support.corp.internal",
        "badge": "24/7 Support",
    },
    {
        "id": "res-6",
        "title": "HR & Benefits Portal (Workday)",
        "category": "Human Resources",
        "description": "Manage PTO, compensation, benefits, and tax documents.",
        "icon": "user-check",
        "url": "https://hr.corp.internal",
        "badge": "Confidential",
    },
]


@router.get("/resources")
def get_employee_resources(user: User = Depends(require_employee)):
    """Return corporate resource directory for the employee portal."""
    return EMPLOYEE_RESOURCES


@router.get("/sessions")
def get_employee_sessions(
    user: User = Depends(require_employee),
    db: Session = Depends(get_db),
):
    """Return the authenticated employee's own sessions."""
    sessions = (
        db.query(UserSession)
        .filter(UserSession.user_id == user.id)
        .order_by(UserSession.login_time.desc())
        .limit(10)
        .all()
    )
    return [
        {
            "session_id": s.session_id,
            "login_time": s.login_time.isoformat() if s.login_time else None,
            "logout_time": s.logout_time.isoformat() if s.logout_time else None,
            "status": s.status,
            "duration_seconds": s.duration_seconds,
        }
        for s in sessions
    ]


@router.post("/telemetry/event", response_model=TelemetryProcessResult)
async def employee_telemetry_event(
    event_in: TelemetryEventCreate,
    user: User = Depends(require_employee),
    db: Session = Depends(get_db),
):
    """Ingest telemetry for the authenticated employee.
    
    SECURITY: The backend overrides the user_id in the event payload
    with the authenticated user's identity from the JWT token.
    The frontend cannot impersonate another employee.
    """
    # Override user_id with authenticated identity — this is the key security measure
    event_in.user_id = user.username

    result = telemetry_service.process_event(db, event_in, source="LIVE")

    # Broadcast to SOC dashboards via WebSocket
    payload = {
        "type": "TELEMETRY_EVENT",
        "data": {
            "event_id": result.event_id,
            "user_id": result.user_id,
            "session_id": result.session_id,
            "event_type": event_in.event_type.upper(),
            "resource": event_in.resource or "N/A",
            "sensitivity": event_in.sensitivity or "low",
            "timestamp": (event_in.timestamp or datetime.utcnow()).isoformat(),
            "risk_score": result.risk_score,
            "severity": result.severity,
            "alert_generated": result.alert_generated,
            "alert_details": result.alert_details,
            "reasons": result.reasons,
            "source": "LIVE",
        }
    }
    asyncio.create_task(ws_manager.broadcast(payload))
    return result


@router.post("/session/login", response_model=TelemetryProcessResult)
async def employee_session_login(
    user: User = Depends(require_employee),
    db: Session = Depends(get_db),
):
    """Record employee login session. Identity from token."""
    session_id = f"emp-{uuid.uuid4().hex[:8]}"
    ev = TelemetryEventCreate(
        user_id=user.username,
        session_id=session_id,
        event_type="LOGIN",
        timestamp=datetime.utcnow(),
        resource="Employee Portal",
        resource_type="auth",
        action="login",
        metadata={"portal": "employee"},
    )
    result = telemetry_service.process_event(db, ev, source="LIVE")

    payload = {
        "type": "SESSION_LOGIN",
        "data": {
            "user_id": user.username,
            "session_id": session_id,
            "timestamp": datetime.utcnow().isoformat(),
            "risk_score": result.risk_score,
            "severity": result.severity,
            "source": "LIVE",
        }
    }
    asyncio.create_task(ws_manager.broadcast(payload))
    return result


@router.post("/session/logout", response_model=TelemetryProcessResult)
async def employee_session_logout(
    session_id: Optional[str] = None,
    user: User = Depends(require_employee),
    db: Session = Depends(get_db),
):
    """Record employee logout session. Identity from token."""
    ev = TelemetryEventCreate(
        user_id=user.username,
        session_id=session_id,
        event_type="LOGOUT",
        timestamp=datetime.utcnow(),
        resource="Employee Portal",
        resource_type="auth",
        action="logout",
    )
    result = telemetry_service.process_event(db, ev, source="LIVE")

    payload = {
        "type": "SESSION_LOGOUT",
        "data": {
            "user_id": user.username,
            "session_id": session_id,
            "timestamp": datetime.utcnow().isoformat(),
            "source": "LIVE",
        }
    }
    asyncio.create_task(ws_manager.broadcast(payload))
    return result
