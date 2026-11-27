from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from ..schemas.activity import ActivityRead
from ..models.activity import Activity
from ..database import get_db

router = APIRouter()

@router.get("/", response_model=List[ActivityRead])
def list_activities(
    user_id: Optional[int] = None,
    event_type: Optional[str] = None,
    start: Optional[datetime] = None,
    end: Optional[datetime] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Activity)
    if user_id is not None:
        query = query.filter(Activity.user_id == user_id)
    if event_type:
        query = query.filter(Activity.event_type == event_type)
    if start:
        query = query.filter(Activity.timestamp >= start)
    if end:
        query = query.filter(Activity.timestamp <= end)
    return query.order_by(Activity.timestamp.desc()).all()
