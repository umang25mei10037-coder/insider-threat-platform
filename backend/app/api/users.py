import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Union

from ..schemas.user import UserRead, UserListItem, UserProfileResponse
from ..models.user import User
from ..database import get_db
from ..services.user_service import find_user_by_identifier, get_user_profile_data

logger = logging.getLogger("sentinel.api.users")
router = APIRouter()

@router.get("/", response_model=List[UserListItem])
def list_users(db: Session = Depends(get_db)):
    """List all user accounts with their department, role, and status."""
    return db.query(User).all()

@router.get("/{user_id}/profile", response_model=UserProfileResponse)
def get_user_profile(user_id: str, db: Session = Depends(get_db)):
    """Return comprehensive user profile, behavioral baseline comparison, 
    risk assessment, sessions, recent activity, alerts, and risk factors."""
    user = find_user_by_identifier(db, user_id)
    if not user:
        logger.warning(f"Profile requested for non-existent user identifier: {user_id}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User account '{user_id}' was not found in the Sentinel UBA database."
        )
    return get_user_profile_data(db, user)

@router.get("/{user_id}", response_model=UserRead)
def get_user(user_id: str, db: Session = Depends(get_db)):
    """Get single user by canonical username (e.g. 'U102') or numeric database ID."""
    user = find_user_by_identifier(db, user_id)
    if not user:
        logger.warning(f"User requested for non-existent user identifier: {user_id}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User account '{user_id}' not found."
        )
    return user
