"""
ML Pipeline — Isolation Forest for anomaly detection.

Trains on baseline user activity data and scores new observations.
"""

import os
import numpy as np
import joblib
from sklearn.ensemble import IsolationForest

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "models")
MODEL_PATH = os.path.join(MODEL_DIR, "isolation_forest.joblib")


def _ensure_model_dir():
    os.makedirs(MODEL_DIR, exist_ok=True)


def generate_baseline_data(n_users: int = 10, days: int = 30) -> np.ndarray:
    """Generate synthetic baseline data.

    Features per observation:
        0: files_accessed (normal ~25, std 8)
        1: login_hour (normal ~9, std 1.5)
        2: sensitive_files (normal ~0.5, std 0.7, clipped >=0)
        3: data_transfer_mb (normal ~10, std 5, clipped >=0)
        4: usb_activity (bernoulli p=0.05)
        5: after_hours (bernoulli p=0.08)
    """
    rng = np.random.default_rng(42)
    n = n_users * days  # one observation per user per day

    files_accessed = rng.normal(25, 8, n).clip(0)
    login_hour = rng.normal(9, 1.5, n).clip(0, 23)
    sensitive_files = rng.normal(0.5, 0.7, n).clip(0)
    data_transfer_mb = rng.normal(10, 5, n).clip(0)
    usb_activity = rng.choice([0, 1], size=n, p=[0.95, 0.05]).astype(float)
    after_hours = rng.choice([0, 1], size=n, p=[0.92, 0.08]).astype(float)

    X = np.column_stack([
        files_accessed,
        login_hour,
        sensitive_files,
        data_transfer_mb,
        usb_activity,
        after_hours,
    ])
    return X


def train_model(X: np.ndarray = None, contamination: float = 0.05) -> IsolationForest:
    """Train Isolation Forest on baseline data and persist the model."""
    if X is None:
        X = generate_baseline_data()

    model = IsolationForest(
        n_estimators=200,
        contamination=contamination,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X)

    _ensure_model_dir()
    joblib.dump(model, MODEL_PATH)
    print(f"Model saved -> {MODEL_PATH}")
    return model


def load_model() -> IsolationForest:
    """Load persisted model."""
    if not os.path.isfile(MODEL_PATH):
        raise FileNotFoundError(f"Model not found at {MODEL_PATH}. Run training first.")
    return joblib.load(MODEL_PATH)


def score_observation(features: np.ndarray) -> float:
    """Score a single observation.

    Parameters
    ----------
    features : np.ndarray of shape (6,)
        [files_accessed, login_hour, sensitive_files, data_transfer_mb, usb_activity, after_hours]

    Returns
    -------
    float
        Anomaly score normalised to 0‑1 range (1 = highly anomalous).
    """
    model = load_model()
    raw = model.decision_function(features.reshape(1, -1))[0]
    # decision_function: negative → anomalous, positive → normal
    # Normalise to 0‑1 where 1 = max anomaly
    score = max(0.0, min(1.0, -raw / 0.5 + 0.5))
    return float(score)


def score_user_scenario(scenario_step: int) -> float:
    """Return a pre-calibrated anomaly score for each simulation step (1‑6)."""
    mapping = {
        1: 0.25,  # after-hours login
        2: 0.55,  # mass file access
        3: 0.70,  # sensitive file
        4: 0.82,  # USB
        5: 0.91,  # data transfer
        6: 0.97,  # full threat pattern
    }
    return mapping.get(scenario_step, 0.0)


# CLI entry point
if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1 and sys.argv[1] == "train":
        train_model()
    else:
        print("Usage: python -m app.ml.pipeline train")
