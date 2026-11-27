import asyncio
import logging
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
from sqlalchemy import func

from ..database import get_db
from ..schemas.telemetry import (
    TelemetryEventCreate,
    TelemetryBatchCreate,
    SessionLoginRequest,
    SessionLogoutRequest,
    TelemetryProcessResult,
)
from ..services.telemetry_service import telemetry_service
from ..services.websocket_manager import ws_manager
from ..models.telemetry import TelemetryEvent
from ..models.session import UserSession
from ..models.alert import Alert

logger = logging.getLogger("sentinel.api.telemetry")
router = APIRouter()

@router.post("/event", response_model=TelemetryProcessResult)
async def ingest_event(event_in: TelemetryEventCreate, db: Session = Depends(get_db)):
    """Ingest a single live security telemetry event."""
    result = telemetry_service.process_event(db, event_in)

    # Broadcast event live to all open SOC dashboards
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

@router.post("/batch", response_model=List[TelemetryProcessResult])
async def ingest_batch(batch_in: TelemetryBatchCreate, db: Session = Depends(get_db)):
    """Ingest a batch of telemetry events."""
    results = []
    for ev in batch_in.events:
        res = telemetry_service.process_event(db, ev)
        results.append(res)
    # Broadcast latest
    if results:
        latest = results[-1]
        payload = {
            "type": "BATCH_TELEMETRY_EVENT",
            "count": len(results),
            "user_id": latest.user_id,
            "risk_score": latest.risk_score,
            "severity": latest.severity,
        }
        asyncio.create_task(ws_manager.broadcast(payload))
    return results

@router.post("/session/login", response_model=TelemetryProcessResult)
@router.post("/login", response_model=TelemetryProcessResult)
async def session_login(login_in: SessionLoginRequest, db: Session = Depends(get_db)):
    """Record user login session and track initial login telemetry."""
    ev = TelemetryEventCreate(
        user_id=login_in.user_id,
        session_id=login_in.session_id,
        event_type="LOGIN",
        timestamp=login_in.timestamp or datetime.utcnow(),
        resource="User Authentication Portal",
        resource_type="auth",
        action="login",
        metadata={
            "ip": login_in.ip_address,
            "user_agent": login_in.user_agent,
            **(login_in.metadata or {})
        },
    )
    result = telemetry_service.process_event(db, ev)
    payload = {
        "type": "SESSION_LOGIN",
        "data": {
            "user_id": result.user_id,
            "session_id": result.session_id,
            "timestamp": datetime.utcnow().isoformat(),
            "risk_score": result.risk_score,
            "severity": result.severity,
        }
    }
    asyncio.create_task(ws_manager.broadcast(payload))
    return result

@router.post("/session/logout", response_model=TelemetryProcessResult)
@router.post("/logout", response_model=TelemetryProcessResult)
async def session_logout(logout_in: SessionLogoutRequest, db: Session = Depends(get_db)):
    """Record user logout session and finalize session duration."""
    ev = TelemetryEventCreate(
        user_id=logout_in.user_id,
        session_id=logout_in.session_id,
        event_type="LOGOUT",
        timestamp=logout_in.timestamp or datetime.utcnow(),
        resource="User Authentication Portal",
        resource_type="auth",
        action="logout",
    )
    result = telemetry_service.process_event(db, ev)
    payload = {
        "type": "SESSION_LOGOUT",
        "data": {
            "user_id": result.user_id,
            "session_id": result.session_id,
            "timestamp": datetime.utcnow().isoformat(),
        }
    }
    asyncio.create_task(ws_manager.broadcast(payload))
    return result

@router.get("/live")
def get_live_telemetry(limit: int = 50, db: Session = Depends(get_db)):
    """Poll latest telemetry events for SOC live feed."""
    events = (
        db.query(TelemetryEvent)
        .order_by(TelemetryEvent.timestamp.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": e.id,
            "session_id": e.session_id,
            "user_id": e.username,
            "event_type": e.event_type,
            "resource": e.resource,
            "resource_type": e.resource_type,
            "sensitivity": e.sensitivity,
            "action": e.action,
            "risk_score": e.risk_score,
            "timestamp": e.timestamp.isoformat() if e.timestamp else None,
            "source": e.source if hasattr(e, 'source') else "LIVE",
        }
        for e in events
    ]

@router.get("/stats")
def get_telemetry_stats(db: Session = Depends(get_db)):
    """Return live activity stats: active sessions, events per minute, and today's volume."""
    now = datetime.utcnow()
    one_min_ago = now - timedelta(minutes=1)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

    active_sessions = (
        db.query(func.count(UserSession.id))
        .filter(UserSession.status == "active")
        .scalar() or 0
    )
    events_last_minute = (
        db.query(func.count(TelemetryEvent.id))
        .filter(TelemetryEvent.timestamp >= one_min_ago)
        .scalar() or 0
    )
    events_today = (
        db.query(func.count(TelemetryEvent.id))
        .filter(TelemetryEvent.timestamp >= today_start)
        .scalar() or 0
    )

    return {
        "active_sessions": active_sessions,
        "events_per_minute": events_last_minute,
        "events_today": events_today,
    }

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """Direct websocket endpoint for telemetry updates."""
    await ws_manager.connect(websocket)
    try:
        while True:
            # Keep connection alive; accept client pings
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception:
        ws_manager.disconnect(websocket)
