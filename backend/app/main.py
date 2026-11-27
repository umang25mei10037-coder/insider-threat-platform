from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from .api import auth, users, dashboard, alerts, activity, detection, simulation, reports, telemetry, ai, employee
from .services.websocket_manager import ws_manager

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Run startup tasks: create tables, seed demo data, train ML model."""
    from .database.init_db import create_demo_data
    create_demo_data()

    # Train ML model if not already present
    import os
    model_path = os.path.join(os.path.dirname(__file__), "..", "models", "isolation_forest.joblib")
    if not os.path.isfile(model_path):
        from .ml.pipeline import train_model
        train_model()

    yield  # app runs here

app = FastAPI(
    title="Sentinel UBA Backend",
    version="2.0.0",
    description="AI-Driven Insider Threat Detection, Real-Time Telemetry & User Behavior Analytics API",
    lifespan=lifespan,
)

# CORS configuration – allow all origins for team demo
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 1. API v1 Routers (/api/v1/...)
app.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication [v1]"])
app.include_router(dashboard.router, prefix="/api/v1/dashboard", tags=["Dashboard [v1]"])
app.include_router(users.router, prefix="/api/v1/users", tags=["Users [v1]"])
app.include_router(alerts.router, prefix="/api/v1/alerts", tags=["Alerts [v1]"])
app.include_router(activity.router, prefix="/api/v1/activity", tags=["Activity [v1]"])
app.include_router(detection.router, prefix="/api/v1/detection", tags=["Detection [v1]"])
app.include_router(simulation.router, prefix="/api/v1/simulation", tags=["Simulation [v1]"])
app.include_router(reports.router, prefix="/api/v1/reports", tags=["Reports [v1]"])
app.include_router(telemetry.router, prefix="/api/v1/telemetry", tags=["Telemetry [v1]"])
app.include_router(telemetry.router, prefix="/api/v1/session", tags=["Session Tracking [v1]"])
app.include_router(ai.router, prefix="/api/v1/ai", tags=["AI Risk Reports [v1]"])

# 2. Employee API (/api/v1/employee/...)
app.include_router(employee.router, prefix="/api/v1/employee", tags=["Employee Portal [v1]"])

# 3. Legacy / Root Routes (for backward compatibility with tests and SDK)
app.include_router(auth.router, prefix="/auth", tags=["Authentication"])
app.include_router(telemetry.router, prefix="/telemetry", tags=["Telemetry"])
app.include_router(telemetry.router, prefix="/session", tags=["Session Tracking"])

# 4. Global WebSocket endpoint for real-time SOC updates
@app.websocket("/ws/telemetry")
@app.websocket("/api/v1/telemetry/ws")
async def global_websocket_endpoint(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception:
        ws_manager.disconnect(websocket)

@app.get("/", tags=["Root"])
def root():
    return {
        "message": "Sentinel UBA API v2.0 is online",
        "live_telemetry": True,
        "api_v1_docs": "/docs",
        "version": "2.0.0",
    }

@app.get("/health", tags=["Root"])
@app.get("/api/health", tags=["Root"])
@app.get("/api/v1/health", tags=["Root"])
def health():
    return {
        "status": "healthy",
        "service": "sentinel-uba-backend",
        "version": "2.0.0",
        "active_ws_clients": len(ws_manager.active_connections),
    }
