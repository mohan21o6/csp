import os
import uuid
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_

from app.core.database import get_db
from app.core.config import settings
from app.models import Report, ReportImage, ReportTimeline, Notification, AuditLog, User
from app.schemas import ReportOut, ReportDetailOut, ReportTimelineOut, ReportImageOut
from app.api.auth import get_current_user
from app.utils.priority_calculator import calculate_suggested_priority

router = APIRouter(prefix="/reports", tags=["Reports"])

def sanitize_report_for_public(report: Report, is_staff: bool = False) -> dict:
    """Masks citizen personal info for public views"""
    data = {
        "id": report.id,
        "report_id": report.report_id,
        "issue_category": report.issue_category,
        "description": report.description,
        "original_language": report.original_language,
        "state": report.state,
        "district": report.district,
        "municipality": report.municipality,
        "ward": report.ward,
        "locality": report.locality,
        "landmark": report.landmark,
        "latitude": report.latitude,
        "longitude": report.longitude,
        "priority": report.priority,
        "status": report.status,
        "anonymous": report.anonymous,
        "near_sensitive_location": report.near_sensitive_location,
        "estimated_water_depth": report.estimated_water_depth,
        "standing_duration_days": report.standing_duration_days,
        "assigned_department_id": report.assigned_department_id,
        "assigned_officer_id": report.assigned_officer_id,
        "assigned_officer_name": report.assigned_officer_name,
        "sla_due_date": report.sla_due_date,
        "resolution_timestamp": report.resolution_timestamp,
        "resolution_notes": report.resolution_notes,
        "duplicate_of_id": report.duplicate_of_id,
        "rejection_reason": report.rejection_reason,
        "created_at": report.created_at,
        "updated_at": report.updated_at,
        "images": [
            {
                "id": img.id,
                "file_path": f"/api/uploads/{os.path.basename(img.file_path)}",
                "filename": img.filename,
                "file_type": img.file_type,
                "image_category": img.image_category,
                "created_at": img.created_at
            }
            for img in report.images
        ]
    }
    if is_staff or not report.anonymous:
        data["reporter_name"] = report.reporter_name
    else:
        data["reporter_name"] = "Anonymous Citizen"
        
    if is_staff:
        data["reporter_phone"] = report.reporter_phone
    else:
        data["reporter_phone"] = None

    return data


@router.post("/suggest-priority")
def suggest_priority_endpoint(
    category: str = Query(...),
    duration_days: int = Query(1),
    near_sensitive: bool = Query(False),
    water_depth: Optional[str] = Query(None)
):
    return calculate_suggested_priority(category, duration_days, near_sensitive, water_depth)


@router.post("", status_code=status.HTTP_201_CREATED)
async def submit_report(
    issue_category: str = Form(...),
    description: str = Form(...),
    ward: str = Form(...),
    locality: str = Form(...),
    latitude: float = Form(...),
    longitude: float = Form(...),
    state: str = Form("Andhra Pradesh"),
    district: str = Form("Krishna"),
    municipality: str = Form("Vijayawada Municipal Corporation"),
    landmark: Optional[str] = Form(None),
    priority: Optional[str] = Form(None),
    anonymous: bool = Form(False),
    reporter_name: Optional[str] = Form(None),
    reporter_phone: Optional[str] = Form(None),
    preferred_language: str = Form("en"),
    near_sensitive_location: bool = Form(False),
    estimated_water_depth: Optional[str] = Form(None),
    standing_duration_days: int = Form(1),
    photos: List[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    # Determine priority if not explicitly provided
    if not priority:
        p_calc = calculate_suggested_priority(
            issue_category, standing_duration_days, near_sensitive_location, estimated_water_depth
        )
        priority = p_calc["suggested_priority"]

    # Generate sequential unique report ID
    count_today = db.query(Report).count() + 1001
    year = datetime.now().year
    report_id = f"STG-{year}-{count_today}"

    # Handle reporter info
    reporter_id = current_user.id if current_user else None
    final_reporter_name = reporter_name or (current_user.full_name if current_user else "Citizen")
    final_reporter_phone = reporter_phone or (current_user.phone if current_user else None)

    # Initial SLA: 48 hours for High/Critical, 96 hours for Medium, 168 hours for Low
    sla_hours = 48 if priority in ["High", "Critical"] else (96 if priority == "Medium" else 168)
    from datetime import timedelta
    sla_due = datetime.now(timezone.utc) + timedelta(hours=sla_hours)

    new_report = Report(
        report_id=report_id,
        reporter_id=reporter_id,
        reporter_name=final_reporter_name,
        reporter_phone=final_reporter_phone,
        issue_category=issue_category,
        description=description,
        original_language=preferred_language,
        state=state,
        district=district,
        municipality=municipality,
        ward=ward,
        locality=locality,
        landmark=landmark,
        latitude=latitude,
        longitude=longitude,
        priority=priority,
        status="Submitted",
        anonymous=anonymous,
        near_sensitive_location=near_sensitive_location,
        estimated_water_depth=estimated_water_depth,
        standing_duration_days=standing_duration_days,
        sla_due_date=sla_due
    )
    db.add(new_report)
    db.commit()
    db.refresh(new_report)

    # Handle File Uploads
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    saved_images = []
    for photo in photos:
        if photo.filename:
            ext = photo.filename.split(".")[-1].lower()
            if ext in settings.ALLOWED_EXTENSIONS:
                safe_name = f"{uuid.uuid4().hex}.{ext}"
                file_dest = os.path.join(settings.UPLOAD_DIR, safe_name)
                content = await photo.read()
                with open(file_dest, "wb") as f:
                    f.write(content)

                img = ReportImage(
                    report_id=new_report.id,
                    file_path=file_dest,
                    filename=photo.filename,
                    file_type=photo.content_type,
                    image_category="report_evidence"
                )
                db.add(img)
                saved_images.append(img)
    db.commit()

    # Initial Timeline Event
    timeline_event = ReportTimeline(
        report_id=new_report.id,
        actor_id=reporter_id,
        actor_name=final_reporter_name if not anonymous else "Citizen",
        actor_role="Citizen",
        event_type="submitted",
        previous_status=None,
        new_status="Submitted",
        public_message=f"Report logged with {priority} priority in {ward}. Routed to municipal dispatch cell."
    )
    db.add(timeline_event)

    # Notification
    if reporter_id:
        notif = Notification(
            user_id=reporter_id,
            report_id=report_id,
            notification_type="report_submitted",
            title="Report Submitted Successfully",
            message=f"Your report {report_id} ({issue_category}) in {ward} has been received and logged for municipal verification."
        )
        db.add(notif)

    # Audit Log
    audit = AuditLog(
        actor_id=reporter_id,
        actor_name=final_reporter_name,
        actor_role="Citizen",
        action="REPORT_SUBMITTED",
        entity_type="report",
        entity_id=report_id,
        details=f"New report created: Category={issue_category}, Ward={ward}, Locality={locality}, Priority={priority}"
    )
    db.add(audit)
    db.commit()
    db.refresh(new_report)

    return {
        "success": True,
        "message": "Stagnant water report submitted successfully.",
        "report_id": new_report.report_id,
        "status": new_report.status,
        "priority": new_report.priority,
        "ward": new_report.ward,
        "created_at": new_report.created_at,
        "sla_due_date": new_report.sla_due_date
    }


@router.get("")
def list_reports(
    q: Optional[str] = Query(None, description="Search keyword in report_id, locality, landmark, description"),
    category: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    ward: Optional[str] = Query(None),
    municipality: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, le=200),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    query = db.query(Report)

    if q:
        search_pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Report.report_id.ilike(search_pattern),
                Report.locality.ilike(search_pattern),
                Report.landmark.ilike(search_pattern),
                Report.description.ilike(search_pattern),
                Report.ward.ilike(search_pattern)
            )
        )

    if category and category != "All":
        query = query.filter(Report.issue_category == category)
    if priority and priority != "All":
        query = query.filter(Report.priority == priority)
    if status and status != "All":
        query = query.filter(Report.status == status)
    if ward and ward != "All":
        query = query.filter(Report.ward == ward)
    if municipality and municipality != "All":
        query = query.filter(Report.municipality == municipality)

    total = query.count()
    reports = query.order_by(desc(Report.created_at)).offset(skip).limit(limit).all()

    is_staff = current_user is not None and current_user.role != "citizen"
    results = [sanitize_report_for_public(r, is_staff=is_staff) for r in reports]

    return {
        "total": total,
        "skip": skip,
        "limit": limit,
        "reports": results
    }


@router.get("/mine")
def get_my_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not current_user:
        raise HTTPException(status_code=401, detail="Please log in to view your reports.")
    reports = db.query(Report).filter(Report.reporter_id == current_user.id).order_by(desc(Report.created_at)).all()
    return [sanitize_report_for_public(r, is_staff=True) for r in reports]


@router.get("/{report_id}")
def get_report_detail(
    report_id: str,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    report = db.query(Report).filter(
        or_(Report.report_id == report_id, Report.id == int(report_id) if report_id.isdigit() else False)
    ).first()

    if not report:
        raise HTTPException(status_code=404, detail=f"Report with ID '{report_id}' was not found.")

    is_staff = current_user is not None and current_user.role != "citizen"
    data = sanitize_report_for_public(report, is_staff=is_staff)

    # Timeline events
    timeline = []
    for ev in report.timeline_events:
        timeline.append({
            "id": ev.id,
            "actor_name": ev.actor_name,
            "actor_role": ev.actor_role,
            "event_type": ev.event_type,
            "previous_status": ev.previous_status,
            "new_status": ev.new_status,
            "public_message": ev.public_message,
            "internal_note": ev.internal_note if is_staff else None,
            "created_at": ev.created_at
        })

    data["timeline_events"] = timeline
    return data
