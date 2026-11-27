import os
import uuid
import csv
import io
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form, Response
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.core.database import get_db
from app.core.config import settings
from app.models import Report, ReportImage, ReportTimeline, Notification, AuditLog, User, Department
from app.schemas import (
    VerifyReportRequest, AssignReportRequest, ChangeStatusRequest,
    EscalateReportRequest, ResolveReportRequest, DuplicateReportRequest
)
from app.api.auth import require_auth, require_roles

router = APIRouter(prefix="/admin", tags=["Administrative Operations"])

STAFF_ROLES = ["ward_officer", "municipal_staff", "municipal_admin", "district_collector", "system_admin"]

def get_report_or_404(report_id: str, db: Session) -> Report:
    report = db.query(Report).filter(
        (Report.report_id == report_id) | (Report.id == int(report_id) if report_id.isdigit() else False)
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail=f"Report '{report_id}' was not found.")
    return report

def notify_reporter(report: Report, title: str, message: str, db: Session):
    if report.reporter_id:
        notif = Notification(
            user_id=report.reporter_id,
            report_id=report.report_id,
            notification_type="status_update",
            title=title,
            message=message
        )
        db.add(notif)


@router.post("/reports/{report_id}/verify")
def verify_report(
    report_id: str,
    payload: VerifyReportRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(STAFF_ROLES))
):
    report = get_report_or_404(report_id, db)
    prev_status = report.status
    report.status = "Verified"
    if payload.priority:
        report.priority = payload.priority
    report.updated_at = datetime.now(timezone.utc)

    # Timeline
    timeline = ReportTimeline(
        report_id=report.id,
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        event_type="verified",
        previous_status=prev_status,
        new_status="Verified",
        public_message=payload.public_message or f"Verified by {current_user.full_name} ({current_user.role.replace('_', ' ').title()}). Priority set to {report.priority}.",
        internal_note=payload.internal_note
    )
    db.add(timeline)

    # Audit
    audit = AuditLog(
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        action="REPORT_VERIFIED",
        entity_type="report",
        entity_id=report.report_id,
        details=f"Status changed to Verified. Priority: {report.priority}"
    )
    db.add(audit)
    notify_reporter(report, "Report Verified", f"Your report {report.report_id} has been verified on-site by the municipal team.", db)

    db.commit()
    return {"success": True, "status": report.status, "priority": report.priority}


@router.post("/reports/{report_id}/assign")
def assign_report(
    report_id: str,
    payload: AssignReportRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(STAFF_ROLES))
):
    report = get_report_or_404(report_id, db)
    dept = db.query(Department).filter(Department.id == payload.department_id).first()
    if not dept:
        raise HTTPException(status_code=400, detail="Specified department does not exist.")

    prev_status = report.status
    report.status = "Assigned"
    report.assigned_department_id = dept.id
    if payload.officer_id:
        officer = db.query(User).filter(User.id == payload.officer_id).first()
        if officer:
            report.assigned_officer_id = officer.id
            report.assigned_officer_name = officer.full_name
    elif payload.officer_name:
        report.assigned_officer_name = payload.officer_name

    report.updated_at = datetime.now(timezone.utc)

    timeline = ReportTimeline(
        report_id=report.id,
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        event_type="assigned",
        previous_status=prev_status,
        new_status="Assigned",
        public_message=payload.public_message or f"Assigned to {dept.name} ({report.assigned_officer_name or 'Field Team'}).",
        internal_note=payload.internal_note
    )
    db.add(timeline)

    audit = AuditLog(
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        action="REPORT_ASSIGNED",
        entity_type="report",
        entity_id=report.report_id,
        details=f"Assigned to department {dept.name}, officer: {report.assigned_officer_name}"
    )
    db.add(audit)
    notify_reporter(report, "Team Assigned", f"Your report {report.report_id} has been assigned to {dept.name}.", db)

    db.commit()
    return {"success": True, "status": report.status, "assigned_department": dept.name, "assigned_officer": report.assigned_officer_name}


@router.post("/reports/{report_id}/status")
def change_report_status(
    report_id: str,
    payload: ChangeStatusRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(STAFF_ROLES))
):
    report = get_report_or_404(report_id, db)
    prev_status = report.status
    report.status = payload.status
    report.updated_at = datetime.now(timezone.utc)

    pub_msg = payload.public_message or f"Status updated to '{payload.status}' by {current_user.full_name}."

    timeline = ReportTimeline(
        report_id=report.id,
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        event_type="status_change",
        previous_status=prev_status,
        new_status=payload.status,
        public_message=pub_msg,
        internal_note=payload.internal_note
    )
    db.add(timeline)

    audit = AuditLog(
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        action=f"STATUS_CHANGED_TO_{payload.status.upper()}",
        entity_type="report",
        entity_id=report.report_id,
        details=f"From {prev_status} to {payload.status}"
    )
    db.add(audit)
    notify_reporter(report, f"Report Status: {payload.status}", pub_msg, db)

    db.commit()
    return {"success": True, "previous_status": prev_status, "new_status": report.status}


@router.post("/reports/{report_id}/resolve")
async def resolve_report(
    report_id: str,
    resolution_notes: str = Form(...),
    internal_note: Optional[str] = Form(None),
    public_message: Optional[str] = Form(None),
    proof_photo: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(STAFF_ROLES))
):
    report = get_report_or_404(report_id, db)
    prev_status = report.status
    report.status = "Resolved"
    report.resolution_timestamp = datetime.now(timezone.utc)
    report.resolution_notes = resolution_notes
    report.updated_at = datetime.now(timezone.utc)

    # If proof photo provided with secure validation
    if proof_photo and proof_photo.filename:
        ext = proof_photo.filename.rsplit(".", 1)[-1].lower() if "." in proof_photo.filename else ""
        if ext not in settings.ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file extension '{ext}'. Allowed extensions: {', '.join(settings.ALLOWED_EXTENSIONS)}"
            )
        if proof_photo.content_type and proof_photo.content_type.lower() not in settings.ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported content type '{proof_photo.content_type}'. Must be image (JPEG, PNG, WebP)."
            )

        content = await proof_photo.read()
        if len(content) > settings.MAX_UPLOAD_SIZE_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"Resolution proof photo ({round(len(content)/(1024*1024), 1)}MB) exceeds maximum limit of {settings.MAX_UPLOAD_SIZE_MB}MB."
            )

        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
        safe_name = f"resolved_{uuid.uuid4().hex}.{ext}"
        file_dest = os.path.join(settings.UPLOAD_DIR, safe_name)
        with open(file_dest, "wb") as f:
            f.write(content)

        img = ReportImage(
            report_id=report.id,
            file_path=file_dest,
            filename=os.path.basename(proof_photo.filename),
            file_type=proof_photo.content_type,
            image_category="resolution_proof"
        )
        db.add(img)

    msg = public_message or f"Issue resolved: {resolution_notes}"
    timeline = ReportTimeline(
        report_id=report.id,
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        event_type="resolved",
        previous_status=prev_status,
        new_status="Resolved",
        public_message=msg,
        internal_note=internal_note
    )
    db.add(timeline)

    audit = AuditLog(
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        action="REPORT_RESOLVED",
        entity_type="report",
        entity_id=report.report_id,
        details=f"Resolved by {current_user.full_name}. Notes: {resolution_notes}"
    )
    db.add(audit)
    notify_reporter(report, "Issue Resolved!", f"Your report {report.report_id} has been resolved: {resolution_notes}", db)

    db.commit()
    return {"success": True, "status": "Resolved", "resolution_timestamp": report.resolution_timestamp}


@router.post("/reports/{report_id}/escalate")
def escalate_report(
    report_id: str,
    payload: EscalateReportRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(STAFF_ROLES))
):
    report = get_report_or_404(report_id, db)
    report.priority = "Critical"
    report.updated_at = datetime.now(timezone.utc)

    msg = f"Escalated to {payload.target_authority}. Reason: {payload.reason}"
    timeline = ReportTimeline(
        report_id=report.id,
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        event_type="escalated",
        previous_status=report.status,
        new_status=report.status,
        public_message=msg,
        internal_note=payload.internal_note
    )
    db.add(timeline)

    audit = AuditLog(
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        action="REPORT_ESCALATED",
        entity_type="report",
        entity_id=report.report_id,
        details=f"Escalated to {payload.target_authority} by {current_user.full_name}. Reason: {payload.reason}"
    )
    db.add(audit)
    db.commit()
    return {"success": True, "message": f"Report escalated to {payload.target_authority}"}


@router.post("/reports/{report_id}/duplicate")
def mark_duplicate(
    report_id: str,
    payload: DuplicateReportRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(STAFF_ROLES))
):
    report = get_report_or_404(report_id, db)
    prev_status = report.status
    report.status = "Duplicate"
    report.duplicate_of_id = payload.parent_report_id
    report.updated_at = datetime.now(timezone.utc)

    msg = f"Marked as duplicate of report {payload.parent_report_id}. Merged into primary resolution queue."
    timeline = ReportTimeline(
        report_id=report.id,
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        event_type="duplicate",
        previous_status=prev_status,
        new_status="Duplicate",
        public_message=msg,
        internal_note=payload.reason
    )
    db.add(timeline)

    audit = AuditLog(
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        action="REPORT_MARKED_DUPLICATE",
        entity_type="report",
        entity_id=report.report_id,
        details=f"Duplicate of {payload.parent_report_id}"
    )
    db.add(audit)
    db.commit()
    return {"success": True, "status": "Duplicate", "duplicate_of_id": payload.parent_report_id}


@router.post("/reports/{report_id}/reopen")
def reopen_report(
    report_id: str,
    reason: str = Form("Water accumulation recurred after rainfall."),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(STAFF_ROLES))
):
    report = get_report_or_404(report_id, db)
    prev_status = report.status
    report.status = "In Progress"
    report.resolution_timestamp = None
    report.updated_at = datetime.now(timezone.utc)

    msg = f"Report reopened for further intervention. Reason: {reason}"
    timeline = ReportTimeline(
        report_id=report.id,
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        event_type="reopened",
        previous_status=prev_status,
        new_status="In Progress",
        public_message=msg,
        internal_note=reason
    )
    db.add(timeline)

    audit = AuditLog(
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        action="REPORT_REOPENED",
        entity_type="report",
        entity_id=report.report_id,
        details=f"Reopened by staff: {reason}"
    )
    db.add(audit)
    db.commit()
    return {"success": True, "status": "In Progress"}


@router.get("/reports/export-csv")
def export_reports_csv(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(STAFF_ROLES))
):
    reports = db.query(Report).order_by(desc(Report.created_at)).all()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Report ID", "Category", "Status", "Priority", "Ward", "Locality",
        "Landmark", "Latitude", "Longitude", "Created At", "Due Date",
        "Assigned Department", "Assigned Officer", "Resolution Notes"
    ])

    for r in reports:
        writer.writerow([
            r.report_id,
            r.issue_category,
            r.status,
            r.priority,
            r.ward,
            r.locality,
            r.landmark or "",
            r.latitude,
            r.longitude,
            r.created_at.strftime("%Y-%m-%d %H:%M:%S") if r.created_at else "",
            r.sla_due_date.strftime("%Y-%m-%d %H:%M:%S") if r.sla_due_date else "",
            r.department.name if r.department else "",
            r.assigned_officer_name or "",
            r.resolution_notes or ""
        ])

    csv_data = output.getvalue()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=stagnisafe_reports_export.csv"}
    )


@router.get("/audit-logs")
def get_audit_logs(
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(STAFF_ROLES))
):
    logs = db.query(AuditLog).order_by(desc(AuditLog.created_at)).limit(limit).all()
    return logs
