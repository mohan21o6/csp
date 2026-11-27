import os
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_, func

from app.core.database import get_db
from app.core.config import settings
from app.models import Report, ReportImage, ReportTimeline, Notification, AuditLog, User
from app.schemas import ReportOut, ReportDetailOut, ReportTimelineOut, ReportImageOut, ReopenReportRequest
from app.api.auth import get_current_user, require_auth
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
        "population_density": getattr(report, "population_density", "Medium (Dense Residential)"),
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
    water_depth: Optional[str] = Query(None),
    population_density: Optional[str] = Query("Medium (Dense Residential)"),
    locality: Optional[str] = Query(None),
    ward: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    # Historical recurrence lookup for transparent prioritization
    historical_count = 0
    if locality or ward:
        filters = []
        if locality:
            filters.append(Report.locality.ilike(f"%{locality.strip()}%"))
        if ward:
            filters.append(Report.ward.ilike(f"%{ward.strip()}%"))
        historical_count = db.query(Report).filter(or_(*filters)).count()

    return calculate_suggested_priority(
        category=category,
        duration_days=duration_days,
        near_sensitive=near_sensitive,
        water_depth=water_depth,
        population_density=population_density,
        historical_recurrence_count=historical_count
    )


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
    population_density: Optional[str] = Form("Medium (Dense Residential)"),
    photos: List[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    # 1. Geographic Coordinate Validation
    if not (-90.0 <= latitude <= 90.0) or not (-180.0 <= longitude <= 180.0):
        raise HTTPException(
            status_code=400,
            detail=f"Invalid GPS coordinates: latitude ({latitude}) must be between -90 and 90, longitude ({longitude}) between -180 and 180."
        )

    # 2. Maximum Photos Limit
    if len(photos) > 5:
        raise HTTPException(status_code=400, detail="Maximum 5 photographic evidence files allowed per report.")

    # 3. Determine priority if not explicitly provided
    if not priority or priority == "All":
        # Check historical recurrence
        hist_count = db.query(Report).filter(
            or_(Report.locality.ilike(f"%{locality.strip()}%"), Report.ward == ward)
        ).count()

        p_calc = calculate_suggested_priority(
            category=issue_category,
            duration_days=standing_duration_days,
            near_sensitive=near_sensitive_location,
            water_depth=estimated_water_depth,
            population_density=population_density,
            historical_recurrence_count=hist_count
        )
        priority = p_calc["suggested_priority"]

    # 4. Generate sequential unique report ID
    count_today = db.query(Report).count() + 1001
    year = datetime.now().year
    report_id = f"STG-{year}-{count_today}"

    # 5. Handle reporter info
    reporter_id = current_user.id if current_user else None
    final_reporter_name = reporter_name or (current_user.full_name if current_user else "Citizen")
    final_reporter_phone = reporter_phone or (current_user.phone if current_user else None)

    # 6. SLA window: 24h for Critical, 48h for High, 96h for Medium, 168h for Low
    if priority == "Critical":
        sla_hours = 24
    elif priority == "High":
        sla_hours = 48
    elif priority == "Medium":
        sla_hours = 96
    else:
        sla_hours = 168

    sla_due = datetime.now(timezone.utc) + timedelta(hours=sla_hours)

    new_report = Report(
        report_id=report_id,
        reporter_id=reporter_id,
        reporter_name=final_reporter_name,
        reporter_phone=final_reporter_phone,
        issue_category=issue_category,
        description=description.strip(),
        original_language=preferred_language,
        state=state,
        district=district,
        municipality=municipality,
        ward=ward,
        locality=locality.strip(),
        landmark=landmark.strip() if landmark else None,
        latitude=latitude,
        longitude=longitude,
        priority=priority,
        status="Submitted",
        anonymous=anonymous,
        near_sensitive_location=near_sensitive_location,
        estimated_water_depth=estimated_water_depth,
        standing_duration_days=standing_duration_days,
        population_density=population_density,
        sla_due_date=sla_due
    )
    db.add(new_report)
    db.commit()
    db.refresh(new_report)

    # 7. Secure File Upload Handling (Size, MIME, and Extension verification)
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    saved_images = []

    for photo in photos:
        if photo and photo.filename:
            # Check extension
            ext = photo.filename.rsplit(".", 1)[-1].lower() if "." in photo.filename else ""
            if ext not in settings.ALLOWED_EXTENSIONS:
                raise HTTPException(
                    status_code=400,
                    detail=f"Unsupported file extension '{ext}'. Allowed extensions: {', '.join(settings.ALLOWED_EXTENSIONS)}"
                )

            # Check MIME type
            if photo.content_type and photo.content_type.lower() not in settings.ALLOWED_MIME_TYPES:
                raise HTTPException(
                    status_code=400,
                    detail=f"Unsupported content type '{photo.content_type}'. Must be a valid image (JPEG, PNG, WebP)."
                )

            # Read content with file size limit enforcement
            content = await photo.read()
            if len(content) > settings.MAX_UPLOAD_SIZE_BYTES:
                raise HTTPException(
                    status_code=413,
                    detail=f"File '{photo.filename}' ({round(len(content)/(1024*1024), 1)}MB) exceeds maximum limit of {settings.MAX_UPLOAD_SIZE_MB}MB."
                )

            safe_name = f"{uuid.uuid4().hex}.{ext}"
            file_dest = os.path.join(settings.UPLOAD_DIR, safe_name)
            with open(file_dest, "wb") as f:
                f.write(content)

            img = ReportImage(
                report_id=new_report.id,
                file_path=file_dest,
                filename=os.path.basename(photo.filename),
                file_type=photo.content_type,
                image_category="report_evidence"
            )
            db.add(img)
            saved_images.append(img)

    db.commit()

    # 8. Initial Timeline Event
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

    # 9. Citizen In-App Notification
    if reporter_id:
        notif = Notification(
            user_id=reporter_id,
            report_id=report_id,
            notification_type="report_submitted",
            title="Report Submitted Successfully",
            message=f"Your report {report_id} ({issue_category}) in {ward} has been received and logged for municipal verification."
        )
        db.add(notif)

    # 10. Audit Log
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
    current_user: User = Depends(require_auth)
):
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


@router.post("/{report_id}/reopen")
def reopen_report(
    report_id: str,
    payload: ReopenReportRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    """
    Allows a citizen who created the report (or municipal staff) to reopen
    a resolved or rejected complaint when water stagnation has recurred.
    """
    report = db.query(Report).filter(
        or_(Report.report_id == report_id, Report.id == int(report_id) if report_id.isdigit() else False)
    ).first()

    if not report:
        raise HTTPException(status_code=404, detail=f"Report '{report_id}' was not found.")

    is_staff = current_user.role != "citizen"
    is_owner = report.reporter_id == current_user.id

    if not (is_staff or is_owner):
        raise HTTPException(
            status_code=403,
            detail="Access denied. Only the citizen who submitted this report or an authorized municipal officer can reopen it."
        )

    if report.status not in ["Resolved", "Rejected"]:
        raise HTTPException(
            status_code=400,
            detail=f"Report is currently '{report.status}'. Only Resolved or Rejected reports can be reopened."
        )

    prev_status = report.status
    report.status = "In Progress" if is_staff else "Under Review"
    report.resolution_timestamp = None
    report.updated_at = datetime.now(timezone.utc)

    msg = f"Report reopened: {payload.reason}"
    timeline = ReportTimeline(
        report_id=report.id,
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        event_type="reopened",
        previous_status=prev_status,
        new_status=report.status,
        public_message=msg,
        internal_note=f"Reopened by {'Staff' if is_staff else 'Citizen'}: {payload.reason}"
    )
    db.add(timeline)

    # Notify reporter if staff reopened it, or notify assigned officer if citizen reopened it
    if is_staff and report.reporter_id:
        notif = Notification(
            user_id=report.reporter_id,
            report_id=report.report_id,
            notification_type="report_reopened",
            title="Report Reopened",
            message=f"Your report {report.report_id} has been reopened for additional intervention: {payload.reason}"
        )
        db.add(notif)
    elif not is_staff and report.assigned_officer_id:
        notif = Notification(
            user_id=report.assigned_officer_id,
            report_id=report.report_id,
            notification_type="report_reopened_by_citizen",
            title="Citizen Reopened Report",
            message=f"Citizen {current_user.full_name} reported recurring water accumulation on report {report.report_id}: {payload.reason}"
        )
        db.add(notif)

    # Audit log
    audit = AuditLog(
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        action="REPORT_REOPENED",
        entity_type="report",
        entity_id=report.report_id,
        details=f"Reopened by {current_user.full_name} ({current_user.role}). Reason: {payload.reason}"
    )
    db.add(audit)
    db.commit()

    return {
        "success": True,
        "message": "Report successfully reopened.",
        "report_id": report.report_id,
        "previous_status": prev_status,
        "new_status": report.status
    }
