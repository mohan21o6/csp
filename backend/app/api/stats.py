from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timezone

from app.core.database import get_db
from app.models import Report

router = APIRouter(prefix="/statistics", tags=["Statistics & Analytics"])

@router.get("/overview")
def get_overview_statistics(db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    total = db.query(Report).count()
    
    pending = db.query(Report).filter(Report.status.in_(["Submitted", "Under Review"])).count()
    under_review = db.query(Report).filter(Report.status == "Under Review").count()
    in_progress = db.query(Report).filter(Report.status.in_(["Verified", "Assigned", "In Progress"])).count()
    resolved = db.query(Report).filter(Report.status == "Resolved").count()
    
    # Overdue: sla_due_date < now and status not in ("Resolved", "Duplicate", "Rejected")
    # Query reports and evaluate SLA
    active_reports = db.query(Report).filter(
        Report.sla_due_date.isnot(None),
        ~Report.status.in_(["Resolved", "Duplicate", "Rejected"])
    ).all()

    overdue_count = 0
    now_ts = now.timestamp()
    for r in active_reports:
        if r.sla_due_date:
            due_dt = r.sla_due_date
            # Ensure timezone comparison
            if due_dt.tzinfo is None:
                due_ts = due_dt.replace(tzinfo=timezone.utc).timestamp()
            else:
                due_ts = due_dt.timestamp()
            if due_ts < now_ts:
                overdue_count += 1
    
    critical = db.query(Report).filter(Report.priority.in_(["High", "Critical"])).count()
    wards_count = db.query(func.count(func.distinct(Report.ward))).scalar() or 0

    return {
        "total_reports": total,
        "pending_reports": pending,
        "under_review_reports": under_review,
        "in_progress_reports": in_progress,
        "resolved_reports": resolved,
        "overdue_reports": overdue_count,
        "critical_reports": critical,
        "wards_monitored": max(wards_count, 1 if total > 0 else 0)
    }


@router.get("/by-status")
def get_reports_by_status(db: Session = Depends(get_db)):
    results = db.query(Report.status, func.count(Report.id)).group_by(Report.status).all()
    return [{"status": r[0], "count": r[1]} for r in results]


@router.get("/by-category")
def get_reports_by_category(db: Session = Depends(get_db)):
    results = db.query(Report.issue_category, func.count(Report.id)).group_by(Report.issue_category).all()
    return [{"category": r[0], "count": r[1]} for r in results]


@router.get("/by-ward")
def get_reports_by_ward(db: Session = Depends(get_db)):
    results = db.query(Report.ward, func.count(Report.id)).group_by(Report.ward).all()
    out = []
    for ward, count in results:
        pending = db.query(Report).filter(Report.ward == ward, ~Report.status.in_(["Resolved", "Duplicate", "Rejected"])).count()
        resolved = db.query(Report).filter(Report.ward == ward, Report.status == "Resolved").count()
        out.append({
            "ward": ward,
            "count": count,
            "pending": pending,
            "resolved": resolved
        })
    return out


@router.get("/monthly")
def get_monthly_trend(db: Session = Depends(get_db)):
    reports = db.query(Report.created_at, Report.status).order_by(Report.created_at.asc()).all()
    month_map = {}
    for r in reports:
        if r.created_at:
            m_key = r.created_at.strftime("%b %Y")
            if m_key not in month_map:
                month_map[m_key] = {"month": m_key, "total": 0, "resolved": 0}
            month_map[m_key]["total"] += 1
            if r.status == "Resolved":
                month_map[m_key]["resolved"] += 1
    
    return list(month_map.values()) if month_map else [
        {"month": datetime.now().strftime("%b %Y"), "total": 0, "resolved": 0}
    ]


@router.get("/hotspots")
def get_recurring_hotspots(db: Session = Depends(get_db)):
    # Group by locality & ward
    results = db.query(
        Report.locality,
        Report.ward,
        func.avg(Report.latitude),
        func.avg(Report.longitude),
        func.count(Report.id)
    ).group_by(Report.locality, Report.ward).all()

    hotspots = []
    for loc, ward, lat, lon, count in results:
        risk = "Critical" if count >= 3 else ("High" if count >= 2 else "Moderate")
        hotspots.append({
            "locality": loc,
            "ward": ward,
            "latitude": round(lat, 5) if lat else 16.54658,
            "longitude": round(lon, 5) if lon else 81.48541,
            "total_incidents": count,
            "risk_level": risk
        })
    hotspots.sort(key=lambda x: x["total_incidents"], reverse=True)
    return hotspots
