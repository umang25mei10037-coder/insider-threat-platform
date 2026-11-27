from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..schemas.simulation import SimulationState
from ..services.simulation import start_simulation, reset_simulation, get_simulation_state
from ..database import get_db

router = APIRouter()

@router.post("/start", response_model=SimulationState)
def api_start_simulation(db: Session = Depends(get_db)):
    try:
        state = start_simulation(db)
        return state
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/reset", response_model=SimulationState)
def api_reset_simulation(db: Session = Depends(get_db)):
    try:
        state = reset_simulation(db)
        return state
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/status", response_model=SimulationState)
def api_simulation_status(db: Session = Depends(get_db)):
    state = get_simulation_state(db)
    return state
