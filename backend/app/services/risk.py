"""
Risk Fusion Engine
"""

from typing import Dict, Any

# Default weight configuration – can be overridden via environment variables later
DEFAULT_WEIGHTS = {
    "anomaly_score": 0.5,
    "behavioral_drift": 0.2,
    "sensitive_file": 0.1,
    "after_hours": 0.1,
    "usb_activity": 0.05,
    "data_transfer": 0.05,
}

def calculate_risk(anomaly_score: float, drift: float, factors: Dict[str, Any], weights: Dict[str, float] = None) -> float:
    """Calculate a 0‑100 risk score.

    Parameters
    ----------
    anomaly_score: float
        Normalised IsolationForest anomaly score (0‑1).
    drift: float
        Behavioural drift metric (0‑1).
    factors: dict
        Additional boolean or numeric indicators, e.g. ``sensitive_file`` (bool), ``after_hours`` (bool), ``usb_activity`` (bool), ``data_transfer_mb`` (float).
    weights: dict, optional
        Override default weights.

    Returns
    -------
    float
        Risk score between 0 and 100.
    """
    w = weights or DEFAULT_WEIGHTS
    # Normalise data_transfer to 0‑1 range using a simple heuristic (cap at 5000 MB)
    data_transfer_norm = min(factors.get("data_transfer_mb", 0) / 5000.0, 1.0)
    # Compute weighted sum
    score = (
        w["anomaly_score"] * anomaly_score +
        w["behavioral_drift"] * drift +
        w["sensitive_file"] * float(factors.get("sensitive_file", False)) +
        w["after_hours"] * float(factors.get("after_hours", False)) +
        w["usb_activity"] * float(factors.get("usb_activity", False)) +
        w["data_transfer"] * data_transfer_norm
    )
    # Clamp to 0‑1 then scale to 0‑100
    return max(0.0, min(score, 1.0)) * 100
