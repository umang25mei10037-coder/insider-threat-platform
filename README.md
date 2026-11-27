# Sentinel UBA v2.0

**AI‑Driven Insider Threat Detection, Real-Time Telemetry & User Behavior Analytics Platform**

A full-stack, university-grade mini-SOC cybersecurity platform that ingests real-time endpoint telemetry, continuously updates behavioral baselines, runs an unsupervised Isolation Forest ML anomaly model, fuses risk indicators using a multi-factor Risk Fusion Engine, and delivers explainable AI threat assessments with an enterprise web console.

---

## What's New in v2.0

- 🚀 **Real-Time Security Telemetry Pipeline**: Ingest single (`/api/v1/telemetry/event`) or batch events from corporate endpoints with instant risk calculation.
- ⚡ **Live WebSocket SOC Stream**: Instantaneous bi-directional threat alert broadcasting over `/ws/telemetry` to active SOC analysts.
- ⏱️ **Session Tracking & Duration Engine**: Logs session start, last activity, and duration upon logout with state tracking (`active` vs `closed`).
- 🤖 **Explainable AI Risk Intelligence**: Automated security assessment (`/api/v1/ai/risk-report/{user_id}`) mapping telemetry to MITRE ATT&CK vectors, investigation steps, and containment actions.
- 💻 **Interactive Employee Demonstration Portal**: Interactive corporate web portal (`/portal`) enabling live simulation of logins, document access, USB mounts, and exfiltration attempts.
- 🐍 **Lightweight Python Sentinel SDK**: Zero-dependency drop-in client library (`sdk/sentinel_sdk.py`) for instrumenting internal company applications.
- 🧪 **Comprehensive Automated Test Suite**: 9 full integration tests verifying profile lookups, telemetry ingestion, risk escalation, session tracking, and AI reports.

---

## Architecture

```
insider-threat-platform/
├── backend/
│   ├── app/
│   │   ├── api/             # API v1 routes (auth, users, alerts, telemetry, ai, etc.)
│   │   ├── database/        # SQLite database engine, session & demo seeders
│   │   ├── ml/              # Behavioral feature engineering & Isolation Forest
│   │   ├── models/          # SQLAlchemy ORM models (user, activity, alert, session, telemetry, ai_report)
│   │   ├── schemas/         # Pydantic schemas with type validation
│   │   ├── services/        # Risk Fusion engine, telemetry processor, AI reporter, WebSocket manager
│   │   └── main.py          # FastAPI application & WebSocket router
│   ├── tests/               # Automated test suite (test_sentinel_live.py)
│   └── requirements.txt
├── frontend/                # React 18 + TypeScript + Vite + Recharts
│   ├── src/
│   │   ├── api/             # Centralized Axios client (/api/v1 prefix & JWT interceptors)
│   │   ├── components/      # Sidebar, Header, KPI cards, charts
│   │   ├── contexts/        # AuthContext (JWT management)
│   │   ├── pages/           # Dashboard, Users, UserDetail, Alerts, Activity, Detection, Simulation, Reports, EmployeePortal
│   │   └── App.tsx          # React Router layout & protected routes
│   └── package.json
├── sdk/                     # Lightweight instrumentation SDK
│   ├── sentinel_sdk.py      # Standard library Python client
│   └── example_app.py       # Simulated employee workload demo
├── run_all.bat              # One-click launcher for Windows CMD
├── run_all.ps1              # One-click launcher for Windows PowerShell
└── README.md
```

---

## Quick Start

### Option 1: One-Click Launch (Windows)

Double click `run_all.bat` or run in PowerShell:
```powershell
.\run_all.ps1
```
This starts both the FastAPI backend on `http://127.0.0.1:8000` and the Vite frontend on `http://localhost:5173`.

### Option 2: Manual Setup

#### 1. Backend Server
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --port 8000 --reload
```
- API Docs: `http://127.0.0.1:8000/docs`
- Health: `http://127.0.0.1:8000/health`

#### 2. Frontend Web Console
```bash
cd frontend
npm install
npm run dev
```
- Web Application: `http://localhost:5173`

---

## Demo Credentials

| Role | Username | Password | Purpose |
|------|----------|----------|---------|
| SOC Administrator | `admin` | `AdminPass123` | Full administrative access to SOC dashboard |
| Monitored Subject | `U102` | *N/A (telemetry ID)* | High-risk insider threat profile for inspection |
| Monitored Subject | `U104` | *N/A (telemetry ID)* | Mid-risk employee profile |
| Monitored Subject | `U101` | *N/A (telemetry ID)* | Baseline normal employee profile |

---

## Testing & Verification

Run the full end-to-end integration test suite:
```bash
python -m unittest backend/tests/test_sentinel_live.py
```

Run the live team employee simulation script:
```bash
python sdk/example_app.py U102
```
Watch the events and alerts stream in real-time onto the Sentinel UBA Dashboard at `http://localhost:5173/dashboard`!

---

## API Highlights (`/api/v1`)

- `POST /api/v1/telemetry/event`: Process live security event and evaluate risk
- `POST /api/v1/session/login`: Record user login and generate session ID
- `POST /api/v1/session/logout`: Finalize session duration
- `GET /api/v1/telemetry/stats`: Return active session count and event rate
- `GET /api/v1/users/{userId}/profile`: Retrieve user behavioral baseline, risk factors, sessions, alerts, and recent activities
- `POST /api/v1/ai/risk-report/{userId}`: Generate grounded explainable AI threat report
- `WS /ws/telemetry`: Real-time WebSocket event and alert broadcast
