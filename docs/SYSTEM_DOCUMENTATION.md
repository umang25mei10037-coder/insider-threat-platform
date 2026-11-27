# Sentinel UBA — System Documentation
**AI‑Driven Insider Threat Detection & User Behavior Analytics Platform**

---

## 1. Executive Summary & Purpose

**Sentinel UBA** is a specialized Security Operations Center (SOC) platform designed to detect, analyze, and mitigate insider threats within an organization. Rather than relying solely on static rules or perimeter firewalls, Sentinel UBA establishes behavioral baselines for users and uses unsupervised Machine Learning (**Isolation Forest**) paired with a multi-factor **Risk Fusion Engine** to detect abnormal deviations, data exfiltration, privilege misuse, and anomalous activity patterns.

---

## 2. High-Level Architecture

The platform is built as a modern, decoupled web application consisting of a FastAPI backend, an SQLite relational database, an scikit-learn ML pipeline, and a React + TypeScript frontend.

```mermaid
flowchart TD
    subgraph Frontend ["Frontend (React + TypeScript + Vite)"]
        UI["SOC Web Console (Port 5173)"]
        Pages["Pages: Dashboard | Users | Alerts | Activity | Detection | Simulation | Reports"]
    end

    subgraph Backend ["Backend (FastAPI REST API - Port 8000)"]
        Router["API Routers (/api/v1)"]
        Auth["Auth & JWT Security"]
        RiskEngine["Risk Fusion Engine"]
        SimService["Attack Simulation Service"]
        MLService["ML Isolation Forest Pipeline"]
    end

    subgraph Storage ["Data & Models"]
        DB[(SQLite / SQLAlchemy ORM)]
        ModelFile["Joblib Persisted Model (isolation_forest.joblib)"]
    end

    UI --> Router
    Router --> Auth
    Router --> RiskEngine
    Router --> SimService
    Router --> MLService
    RiskEngine --> MLService
    MLService --> ModelFile
    SimService --> DB
    Router --> DB
```

---

## 3. Technology Stack

| Layer | Technologies Used | Purpose |
| :--- | :--- | :--- |
| **Backend** | Python 3.11+, FastAPI, Uvicorn | High-performance asynchronous REST API with automatic OpenAPI documentation. |
| **Data & ORM** | SQLAlchemy, SQLite | Relational database mapping for users, profiles, activities, and alerts. |
| **Machine Learning** | Scikit-learn, NumPy, Joblib | Unsupervised anomaly detection via `IsolationForest`, model persistence and scoring. |
| **Security & Auth** | Passlib, Bcrypt, PyJWT | Password hashing, JWT token generation, role-based protection (Admin / Analyst). |
| **Frontend** | React 19, TypeScript, Vite | Fast, typed, modular single-page SOC web console. |
| **Styling & UI** | Vanilla CSS, Lucide React | Cyberpunk/SOC dark aesthetic, responsive cards, glassmorphic HUDs, live indicators. |

---

## 4. Machine Learning & Anomaly Detection Pipeline

The ML pipeline is located at [`app/ml/pipeline.py`](../backend/app/ml/pipeline.py).

### Feature Vector Specification
The model analyzes 6 behavioral dimensions per user-day:
1. `files_accessed` (float): Number of files touched in a day (baseline: ~25, std: 8).
2. `login_hour` (float): Time of day for primary activity (baseline: ~09:00 AM, std: 1.5).
3. `sensitive_files` (float): Count of restricted/classified files accessed (baseline: ~0.5).
4. `data_transfer_mb` (float): Outbound data transfer in megabytes (baseline: ~10 MB).
5. `usb_activity` (binary: 0 or 1): Flash drive or external peripheral insertion.
6. `after_hours` (binary: 0 or 1): Activity occurring outside official corporate working hours.

### Isolation Forest Engine
- **Model**: `sklearn.ensemble.IsolationForest`
- **Parameters**: 200 estimators, 5% expected contamination rate.
- **Normalization**: Translates `decision_function` raw distance to a calibrated `0.0 – 1.0` anomaly scale where `1.0` indicates extreme anomaly.

---

## 5. Multi-Factor Risk Fusion Engine

Located at [`app/services/risk.py`](../backend/app/services/risk.py), this component combines statistical machine learning output with rule-based security heuristics:

$$\text{Risk Score} = \sum (w_i \times F_i) \times 100$$

| Factor | Weight ($w_i$) | Description |
| :--- | :--- | :--- |
| **Isolation Forest Anomaly** | `0.50` (50%) | Unsupervised behavioral deviation score |
| **Behavioral Drift** | `0.20` (20%) | Moving average delta from user baseline profile |
| **Sensitive File Access** | `0.10` (10%) | Accessing classified / restricted file paths |
| **After-Hours Access** | `0.10` (10%) | Logins between 10:00 PM and 06:00 AM |
| **USB Activity** | `0.05` (5%) | Removable storage plugged in |
| **Data Transfer Volume** | `0.05` (5%) | Normalized volume up to 5,000 MB cap |

---

## 6. Live Threat Simulation (Attack Kill-Chain)

The platform includes an interactive attack simulator targeting employee `U102`, demonstrating how an insider's threat score escalates in real-time as an exfiltration campaign unfolds:

```mermaid
sequenceDiagram
    autonumber
    actor Analyst as SOC Analyst (UI)
    participant Sim as Simulation Engine
    participant Risk as Risk Fusion Engine
    participant DB as SQLite Database

    Analyst->>Sim: Step 1: After-Hours Login (02:37 AM)
    Sim->>Risk: Score = 18 (Low)
    Sim->>DB: Log Activity
    Analyst->>Sim: Step 2: Mass File Access (347 files in 12 min)
    Sim->>Risk: Score = 42 (Elevated)
    Sim->>DB: Log Activity
    Analyst->>Sim: Step 3: Classified Access (Project_Zenith_v3.docx)
    Sim->>Risk: Score = 61 (Medium)
    Sim->>DB: Log Activity
    Analyst->>Sim: Step 4: USB Storage Connected (SanDisk 128GB)
    Sim->>Risk: Score = 75 (High)
    Sim->>DB: Log Activity
    Analyst->>Sim: Step 5: Data Exfiltration (1.2 GB to external drive)
    Sim->>Risk: Score = 88 (High)
    Sim->>DB: Log Activity
    Analyst->>Sim: Step 6: Trigger Incident & Alert
    Sim->>Risk: Score = 92 (Critical)
    Sim->>DB: Generate Critical Alert & Root Cause Analysis
```

---

## 7. Frontend User Interface Modules

The web frontend provides 8 specialized SOC operational views:

1. **Dashboard (`/dashboard`)**:
   - Executive KPIs: Total Monitored Users, High-Risk Users, Open Alerts, Today's Events.
   - Severity Distribution and Threat Trend Charts.
   - Real-Time Activity Log stream with instant severity badges.
   - Watchlist / Top Risk Users leaderboard.
2. **User Management (`/users`)**:
   - Comprehensive employee directory with risk categorization (Low, Medium, High).
   - Drill-down into individual profiles via UserDetail.
3. **Alert Center (`/alerts`)**:
   - Triaging queue for security incidents.
   - Root-cause breakdown tags (e.g. "After-hours login", "Classified file access").
   - Status updates (Mark as Reviewed / Resolved).
4. **Activity Stream (`/activity`)**:
   - Filterable, searchable raw telemetry events across all endpoints and accounts.
5. **Detection Engine (`/detection`)**:
   - Model health, contamination rate configuration, and test feature vector scoring.
6. **Threat Simulation (`/simulation`)**:
   - Interactive live control room to advance or reset the 6-step attack scenario with immediate graphical feedback.
7. **Reports & Exports (`/reports`)**:
   - Export incidents and user activity records to CSV or JSON formats for auditing.
8. **About Page (`/about`)**:
   - Platform architecture, detection methodology, and dataset attribution.

---

## 8. Database Schema & Models

Located in `app/models/`:

- **`User`**: Account credentials, admin flags, activation status.
- **`UserProfile`**: Rolling behavioral baseline stats (`avg_files_per_day`, `avg_login_hour`, `typical_transfer_mb`).
- **`Activity`**: Audit trail events with event types (`login`, `file_access`, `usb`, `data_transfer`), timestamp, details, and step risk score.
- **`Alert`**: Security incidents triggered when threshold breached, including severity level and review status.
- **`AlertReason`**: Normalized explainability tags associated with an alert.

---

## 9. API Reference Highlights

All endpoints are prefixed with `/api/v1` and documented automatically at `http://127.0.0.1:8000/docs`:

- `POST /api/v1/auth/token`: OAuth2 password bearer token exchange.
- `GET /api/v1/dashboard/stats`: Aggregated metrics for the overview dashboard.
- `GET /api/v1/users`: List of monitored employees with current threat ratings.
- `GET /api/v1/alerts`: Paginated security incident alerts with review filter.
- `PATCH /api/v1/alerts/{id}/review`: Acknowledge or dismiss an alert.
- `POST /api/v1/simulation/start`: Advance or launch the attack scenario step.
- `POST /api/v1/simulation/reset`: Reset simulation back to clean baseline.
- `POST /api/v1/detection/score`: Score custom 6-feature observation vector.
- `GET /api/v1/reports/export`: Download activity and threat logs in CSV/JSON.

---

## 10. Credentials & Quick Run

- **Web App**: [http://localhost:5173](http://localhost:5173)
- **API Swagger**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **Admin Login**: `admin` / `AdminPass123`
- **Standard User**: `U101` (through `U110`) / `UserPass123`
