import json
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from ..database import get_db
from ..services.ai_service import ai_report_service
from ..models.ai_report import AIReport

router = APIRouter()

@router.post("/risk-report/{user_id}")
def generate_risk_report(user_id: str, db: Session = Depends(get_db)):
    """Generate explainable AI risk report for a monitored user."""
    try:
        report = ai_report_service.generate_report(db, user_id)
        return report
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"AI Report generation error: {str(e)}")

@router.get("/reports")
def list_ai_reports(user_id: Optional[str] = None, limit: int = 20, db: Session = Depends(get_db)):
    """List historical AI security assessment reports."""
    query = db.query(AIReport)
    if user_id:
        query = query.filter(AIReport.username == user_id)
    reports = query.order_by(AIReport.generated_at.desc()).limit(limit).all()

    results = []
    for r in reports:
        parsed_content = {}
        try:
            parsed_content = json.loads(r.content_json)
        except Exception:
            pass
        results.append({
            "id": r.id,
            "user_id": r.username,
            "risk_score": r.risk_score,
            "severity": r.severity,
            "executive_summary": r.executive_summary,
            "generated_at": r.generated_at.isoformat() if r.generated_at else None,
            "report": parsed_content,
        })
    return results
