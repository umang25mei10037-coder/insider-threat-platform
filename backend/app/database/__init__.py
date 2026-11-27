from .engine import Base, engine, SessionLocal
from sqlalchemy.orm import Session

def get_db():
    """FastAPI dependency that yields a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
