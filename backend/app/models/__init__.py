from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, Text, DateTime, ForeignKey, Index
)
from sqlalchemy.orm import relationship
from app.core.database import Base

def utc_now():
    return datetime.now(timezone.utc)

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=True)
    phone = Column(String(20), index=True, nullable=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), default="citizen", nullable=False)  
    # citizen, ward_officer, municipal_staff, municipal_admin, district_collector, system_admin
    preferred_language = Column(String(10), default="en")
    assigned_ward = Column(String(100), nullable=True)
    assigned_municipality = Column(String(150), nullable=True)
    assigned_district = Column(String(100), nullable=True)
    account_status = Column(String(20), default="active")
    created_at = Column(DateTime, default=utc_now)

    reports = relationship("Report", back_populates="reporter", foreign_keys="Report.reporter_id")
    assigned_reports = relationship("Report", back_populates="assigned_officer", foreign_keys="Report.assigned_officer_id")
    notifications = relationship("Notification", back_populates="user")


class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    municipality = Column(String(150), nullable=False)
    description = Column(String(255), nullable=True)
    contact_email = Column(String(150), nullable=True)
    contact_phone = Column(String(30), nullable=True)
    active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utc_now)

    reports = relationship("Report", back_populates="department")


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(String(50), unique=True, index=True, nullable=False)
    reporter_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    reporter_name = Column(String(120), nullable=True)
    reporter_phone = Column(String(30), nullable=True)
    
    issue_category = Column(String(80), nullable=False, index=True)
    description = Column(Text, nullable=False)
    original_language = Column(String(10), default="en")
    
    state = Column(String(100), default="Andhra Pradesh", nullable=False)
    district = Column(String(100), default="Krishna", nullable=False, index=True)
    municipality = Column(String(150), default="Vijayawada Municipal Corporation", nullable=False, index=True)
    ward = Column(String(120), nullable=False, index=True)
    locality = Column(String(200), nullable=False, index=True)
    landmark = Column(String(200), nullable=True)
    
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    
    priority = Column(String(20), default="Medium", index=True) # Low, Medium, High, Critical
    status = Column(String(30), default="Submitted", index=True) 
    # Submitted, Under Review, Verified, Assigned, In Progress, Resolved, Rejected, Duplicate
    
    anonymous = Column(Boolean, default=False)
    near_sensitive_location = Column(Boolean, default=False)
    estimated_water_depth = Column(String(50), nullable=True)
    standing_duration_days = Column(Integer, default=1)
    population_density = Column(String(50), nullable=True) # High, Medium, Low
    
    assigned_department_id = Column(Integer, ForeignKey("departments.id"), nullable=True)
    assigned_officer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    assigned_officer_name = Column(String(120), nullable=True)
    
    sla_due_date = Column(DateTime, nullable=True, index=True)
    resolution_timestamp = Column(DateTime, nullable=True)
    resolution_notes = Column(Text, nullable=True)
    duplicate_of_id = Column(String(50), nullable=True)
    rejection_reason = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=utc_now, index=True)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    reporter = relationship("User", back_populates="reports", foreign_keys=[reporter_id])
    assigned_officer = relationship("User", back_populates="assigned_reports", foreign_keys=[assigned_officer_id])
    department = relationship("Department", back_populates="reports")
    images = relationship("ReportImage", back_populates="report", cascade="all, delete-orphan")
    timeline_events = relationship("ReportTimeline", back_populates="report", cascade="all, delete-orphan", order_by="ReportTimeline.created_at.asc()")


class ReportImage(Base):
    __tablename__ = "report_images"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("reports.id"), nullable=False)
    file_path = Column(String(300), nullable=False)
    filename = Column(String(200), nullable=False)
    file_type = Column(String(50), nullable=True)
    image_category = Column(String(50), default="report_evidence") # report_evidence, resolution_proof
    created_at = Column(DateTime, default=utc_now)

    report = relationship("Report", back_populates="images")


class ReportTimeline(Base):
    __tablename__ = "report_timeline"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("reports.id"), nullable=False)
    actor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    actor_name = Column(String(120), nullable=False, default="System")
    actor_role = Column(String(50), nullable=False, default="System")
    event_type = Column(String(50), nullable=False)
    # submitted, reviewed, verified, assigned, in_progress, public_update, resolved, rejected, reopened, escalated
    previous_status = Column(String(50), nullable=True)
    new_status = Column(String(50), nullable=True)
    public_message = Column(Text, nullable=False)
    internal_note = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    report = relationship("Report", back_populates="timeline_events")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    report_id = Column(String(50), nullable=True)
    notification_type = Column(String(50), default="report_update")
    title = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utc_now)

    user = relationship("User", back_populates="notifications")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    actor_id = Column(Integer, nullable=True)
    actor_name = Column(String(120), nullable=False, default="Anonymous")
    actor_role = Column(String(50), nullable=False, default="Citizen")
    action = Column(String(80), nullable=False)
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(String(80), nullable=False)
    details = Column(Text, nullable=True)
    ip_address = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=utc_now)


class IntegrationConfig(Base):
    __tablename__ = "integration_configs"

    id = Column(Integer, primary_key=True, index=True)
    provider_name = Column(String(100), nullable=False)
    integration_type = Column(String(50), nullable=False) # webhook, sms, email, nic_portal
    enabled = Column(Boolean, default=False)
    status_label = Column(String(50), default="pending_configuration")
    endpoint_url = Column(String(255), nullable=True)
    config_metadata = Column(Text, nullable=True)
    last_sync_at = Column(DateTime, nullable=True)
    last_error = Column(Text, nullable=True)
    delivery_logs = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now)
