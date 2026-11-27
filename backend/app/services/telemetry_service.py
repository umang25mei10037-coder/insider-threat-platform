import uuid
import json
import logging
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
import numpy as np
from sqlalchemy.orm import Session
from sqlalchemy import func

from ..models.user import User
from ..models.user_profile import UserProfile
from ..models.session import UserSession
from ..models.telemetry import TelemetryEvent
from ..models.activity import Activity
from ..models.alert import Alert
from ..models.alert_reason import AlertReason
from ..models.risk_snapshot import RiskSnapshot
from ..schemas.telemetry import TelemetryEventCreate, TelemetryProcessResult
from ..services.user_service import find_user_by_identifier
from ..services.risk import calculate_risk
from ..ml.pipeline import score_observation

logger = logging.getLogger("sentinel.telemetry")

class TelemetryService:
    def __init__(self):
        pass

    def process_event(self, db: Session, event_in: TelemetryEventCreate, source: str = "LIVE") -> TelemetryProcessResult:
        """Main telemetry ingestion pipeline.
        
        Persists event, manages session, calculates aggregated features,
        runs Isolation Forest anomaly detection, computes risk fusion,
        creates alerts if thresholds exceeded, and returns processed result.
        """
        # 1. Resolve canonical user
        user = find_user_by_identifier(db, event_in.user_id)
        if not user:
            # Auto-provision user if new team member account
            logger.info("Auto-provisioning monitored user for identifier: %s", event_in.user_id)
            user = User(
                username=event_in.user_id,
                email=f"{event_in.user_id.lower()}@example.com",
                hashed_password="N/A",
                is_active=True,
                is_admin=False,
                department="Engineering",
                role="Monitored User",
            )
            db.add(user)
            db.flush()
            # Default baseline
            prof = UserProfile(
                user_id=user.id,
                avg_files_per_day=25.0,
                avg_login_hour=9.0,
                avg_sensitive_files=0,
                avg_data_transfer_mb=10.0,
                avg_usb_usage=False,
            )
            db.add(prof)
            db.flush()

        timestamp = event_in.timestamp or datetime.utcnow()
        session_id = event_in.session_id or str(uuid.uuid4())
        event_type = event_in.event_type.upper().strip()

        # 2. Session Lifecycle Handling
        session = db.query(UserSession).filter(UserSession.session_id == session_id).first()
        if event_type == "LOGIN":
            if not session:
                session = UserSession(
                    session_id=session_id,
                    user_id=user.id,
                    username=user.username,
                    login_time=timestamp,
                    last_activity=timestamp,
                    ip_address=(event_in.metadata or {}).get("ip", "127.0.0.1"),
                    user_agent=(event_in.metadata or {}).get("user_agent", "SentinelSDK/1.0"),
                    status="active",
                )
                db.add(session)
            else:
                session.status = "active"
                session.last_activity = timestamp
        elif event_type == "LOGOUT":
            if session:
                session.logout_time = timestamp
                session.last_activity = timestamp
                session.status = "closed"
                if session.login_time:
                    session.duration_seconds = max(0.0, (timestamp - session.login_time).total_seconds())
        else:
            # General event: maintain active session or link to latest
            if not session:
                latest_active = (
                    db.query(UserSession)
                    .filter(UserSession.user_id == user.id, UserSession.status == "active")
                    .order_by(UserSession.last_activity.desc())
                    .first()
                )
                if latest_active:
                    session = latest_active
                    session.last_activity = timestamp
                else:
                    session = UserSession(
                        session_id=session_id,
                        user_id=user.id,
                        username=user.username,
                        login_time=timestamp,
                        last_activity=timestamp,
                        status="active",
                    )
                    db.add(session)
            else:
                session.last_activity = timestamp

        db.flush()

        # 3. Persist Telemetry Event
        metadata_str = json.dumps(event_in.metadata or {})
        telemetry_rec = TelemetryEvent(
            session_id=session_id,
            user_id=user.id,
            username=user.username,
            event_type=event_type,
            resource=event_in.resource,
            resource_type=event_in.resource_type,
            sensitivity=event_in.sensitivity or "low",
            action=event_in.action,
            metadata_json=metadata_str,
            source=source,
            timestamp=timestamp,
        )
        db.add(telemetry_rec)

        # Mirror into Activity for backward-compatibility with all existing SOC feeds
        details_snippet = f"{event_type}: {event_in.resource or event_in.action or 'system action'}"
        if event_in.sensitivity in ["high", "critical"]:
            details_snippet += f" [{event_in.sensitivity.upper()} SENSITIVITY]"

        activity_rec = Activity(
            user_id=user.id,
            event_type=event_type.lower(),
            timestamp=timestamp,
            details=details_snippet,
            risk_score=0.0,  # updated below
        )
        db.add(activity_rec)
        db.flush()

        # 4. Behavioral Feature Aggregation (Last 24 Hours)
        since_24h = timestamp - timedelta(hours=24)
        recent_events = (
            db.query(TelemetryEvent)
            .filter(TelemetryEvent.user_id == user.id, TelemetryEvent.timestamp >= since_24h)
            .all()
        )

        files_accessed = 0
        sensitive_files = 0
        data_transfer_mb = 0.0
        usb_activity = 0.0
        login_hour = float(timestamp.hour) + float(timestamp.minute) / 60.0
        after_hours = 1.0 if (timestamp.hour < 6 or timestamp.hour >= 22 or timestamp.weekday() >= 5) else 0.0

        for ev in recent_events:
            ev_type = ev.event_type.upper()
            if ev_type in ["FILE_ACCESS", "FILE_DOWNLOAD", "FILE_UPLOAD"]:
                files_accessed += 1
            if ev.sensitivity in ["high", "critical"] or ev_type == "SENSITIVE_RESOURCE_ACCESS":
                sensitive_files += 1
            if ev_type == "FILE_DOWNLOAD":
                # Check transfer size from metadata if available
                ev_meta = {}
                try:
                    if ev.metadata_json:
                        ev_meta = json.loads(ev.metadata_json)
                except Exception:
                    pass
                data_transfer_mb += float(ev_meta.get("size_mb", 50.0))
            elif ev_type == "DATA_EXPORT":
                data_transfer_mb += 500.0
            if "USB" in ev_type or "usb" in (ev.resource or "").lower():
                usb_activity = 1.0
            if ev_type == "LOGIN" and ev.timestamp:
                login_hour = float(ev.timestamp.hour) + float(ev.timestamp.minute) / 60.0

        # Cap features to sensible ranges
        files_accessed = max(1, files_accessed)

        # 5. Isolation Forest Anomaly Scoring
        feature_vector = np.array([
            float(files_accessed),
            float(login_hour),
            float(sensitive_files),
            float(data_transfer_mb),
            float(usb_activity),
            float(after_hours),
        ])

        try:
            anomaly_score = score_observation(feature_vector)
        except Exception as e:
            logger.warning("IsolationForest scoring fallback: %s", e)
            anomaly_score = 0.2

        # 6. Behavioral Drift Computation against UserProfile
        profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
        base_files = profile.avg_files_per_day if profile else 25.0
        base_hour = profile.avg_login_hour if profile else 9.0
        base_transfer = profile.avg_data_transfer_mb if profile else 10.0

        file_drift = min(abs(files_accessed - base_files) / 50.0, 1.0)
        hour_drift = min(abs(login_hour - base_hour) / 12.0, 1.0)
        transfer_drift = min(abs(data_transfer_mb - base_transfer) / 500.0, 1.0)
        sensitive_drift = min(sensitive_files / 3.0, 1.0)

        behavioral_drift = (file_drift * 0.3 + hour_drift * 0.2 + transfer_drift * 0.25 + sensitive_drift * 0.25)
        behavioral_drift = max(0.0, min(1.0, behavioral_drift))

        # 7. Risk Fusion Engine
        factors = {
            "sensitive_file": sensitive_files > 0,
            "after_hours": bool(after_hours),
            "usb_activity": bool(usb_activity),
            "data_transfer_mb": data_transfer_mb,
        }
        raw_risk = calculate_risk(anomaly_score, behavioral_drift, factors)
        risk_score = round(max(0.0, min(100.0, raw_risk)), 1)

        if risk_score >= 80.0:
            severity = "CRITICAL"
        elif risk_score >= 60.0:
            severity = "HIGH"
        elif risk_score >= 40.0:
            severity = "MEDIUM"
        else:
            severity = "LOW"

        # Update activity & telemetry records with calculated risk
        activity_rec.risk_score = risk_score
        telemetry_rec.risk_score = risk_score

        # 8. Record Risk Snapshot
        factors_snapshot = {
            "files_accessed": files_accessed,
            "login_hour": round(login_hour, 2),
            "sensitive_files": sensitive_files,
            "data_transfer_mb": round(data_transfer_mb, 1),
            "usb_activity": bool(usb_activity),
            "after_hours": bool(after_hours),
            "drift": round(behavioral_drift, 3),
        }
        snapshot = RiskSnapshot(
            user_id=user.id,
            username=user.username,
            risk_score=risk_score,
            severity=severity,
            anomaly_score=round(anomaly_score, 3),
            behavioral_drift=round(behavioral_drift, 3),
            factors_json=json.dumps(factors_snapshot),
            timestamp=timestamp,
        )
        db.add(snapshot)

        # 9. Alert Engine
        reasons = []
        if after_hours:
            reasons.append("After-hours activity detected")
        if sensitive_files > 0:
            reasons.append(f"Sensitive resource access ({sensitive_files} classified items)")
        if files_accessed > base_files * 2:
            reasons.append(f"High file access volume ({files_accessed} files)")
        if usb_activity:
            reasons.append("USB removable storage activity detected")
        if data_transfer_mb > 100.0:
            reasons.append(f"Abnormal outbound data transfer ({int(data_transfer_mb)} MB)")
        if behavioral_drift > 0.4:
            reasons.append(f"Behavioral baseline drift ({behavioral_drift:.2f})")

        alert_generated = False
        alert_details = None

        # Generate alert if risk is elevated (>= 60) or specific critical threat event
        if risk_score >= 60.0:
            # Throttle duplicate alerts: only create if no alert for this user in last 3 minutes
            recent_alert = (
                db.query(Alert)
                .filter(Alert.user_id == user.id, Alert.created_at >= timestamp - timedelta(minutes=3))
                .first()
            )
            if not recent_alert:
                alert = Alert(
                    user_id=user.id,
                    risk_score=risk_score,
                    severity=severity.lower(),
                    description=f"Automated Alert: {reasons[0] if reasons else 'Unusual behavioral anomaly'}",
                    created_at=timestamp,
                    is_reviewed=False,
                )
                db.add(alert)
                db.flush()
                for r in (reasons or ["Elevated threat score"]):
                    db.add(AlertReason(alert_id=alert.id, reason=r))
                alert_generated = True
                alert_details = {
                    "id": alert.id,
                    "risk_score": risk_score,
                    "severity": severity,
                    "description": alert.description,
                    "reasons": reasons,
                    "created_at": timestamp.isoformat(),
                }

        db.commit()

        return TelemetryProcessResult(
            status="success",
            event_id=telemetry_rec.id,
            user_id=user.username,
            session_id=session_id,
            risk_score=risk_score,
            severity=severity,
            anomaly_score=round(anomaly_score, 3),
            behavioral_drift=round(behavioral_drift, 3),
            alert_generated=alert_generated,
            alert_details=alert_details,
            reasons=reasons,
        )

telemetry_service = TelemetryService()
