"""
Simulation service — drives the live threat simulation for user U102.
"""

from datetime import datetime
from sqlalchemy.orm import Session
from ..models.user import User
from ..models.activity import Activity
from ..models.alert import Alert
from ..models.alert_reason import AlertReason
from ..schemas.simulation import SimulationState, SimulationEvent

# In-memory simulation state (single-tenant demo)
_sim_state: dict = {
    "is_running": False,
    "current_step": 0,
    "events": [],
    "started_at": None,
}

# The scripted scenario steps
SCENARIO = [
    {"event_type": "login", "description": "After-hours login detected (02:37 AM)", "risk": 18},
    {"event_type": "file_access", "description": "Mass file access — 347 files in 12 minutes", "risk": 42},
    {"event_type": "sensitive_file", "description": "Accessed classified project files (Project_Zenith_v3.docx)", "risk": 61},
    {"event_type": "usb", "description": "USB storage device connected (SanDisk 128GB)", "risk": 75},
    {"event_type": "data_transfer", "description": "Large data exfiltration — 1.2 GB to external drive", "risk": 88},
    {"event_type": "alert", "description": "CRITICAL ALERT: Insider threat pattern confirmed", "risk": 92},
]


def get_simulation_state(db: Session) -> SimulationState:
    return SimulationState(
        is_running=_sim_state["is_running"],
        current_step=_sim_state["current_step"],
        total_steps=len(SCENARIO),
        risk_score=_sim_state["events"][-1].risk_score if _sim_state["events"] else 0.0,
        target_user="U102",
        events=_sim_state["events"],
        started_at=_sim_state["started_at"],
    )


def start_simulation(db: Session) -> SimulationState:
    """Advance the simulation by one step, or start it if not running."""
    if not _sim_state["is_running"]:
        # Reset and start fresh
        _sim_state["is_running"] = True
        _sim_state["current_step"] = 0
        _sim_state["events"] = []
        _sim_state["started_at"] = datetime.utcnow()

    step_idx = _sim_state["current_step"]
    if step_idx >= len(SCENARIO):
        # Already finished — just return state
        _sim_state["is_running"] = False
        return get_simulation_state(db)

    step = SCENARIO[step_idx]
    now = datetime.utcnow()

    # Find target user
    target = db.query(User).filter(User.username == "U102").first()
    user_id = target.id if target else 2

    # Persist the activity
    act = Activity(
        user_id=user_id,
        event_type=step["event_type"],
        timestamp=now,
        details=step["description"],
        risk_score=step["risk"],
    )
    db.add(act)

    # On the last step, also create an alert
    if step_idx == len(SCENARIO) - 1:
        alert = Alert(
            user_id=user_id,
            risk_score=step["risk"],
            severity="critical",
            description=step["description"],
            created_at=now,
            is_reviewed=False,
        )
        db.add(alert)
        db.flush()
        for reason_text in [
            "After-hours login",
            "Mass file access (347 files)",
            "Classified file access",
            "USB device connected",
            "Large data exfiltration (1.2 GB)",
        ]:
            db.add(AlertReason(alert_id=alert.id, reason=reason_text))
        _sim_state["is_running"] = False

    db.commit()

    event = SimulationEvent(
        step=step_idx + 1,
        event_type=step["event_type"],
        description=step["description"],
        risk_score=step["risk"],
        timestamp=now,
    )
    _sim_state["events"].append(event)
    _sim_state["current_step"] = step_idx + 1

    return get_simulation_state(db)


def reset_simulation(db: Session) -> SimulationState:
    """Reset simulation to initial state."""
    _sim_state["is_running"] = False
    _sim_state["current_step"] = 0
    _sim_state["events"] = []
    _sim_state["started_at"] = None
    return get_simulation_state(db)
