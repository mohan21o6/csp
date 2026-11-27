from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import Optional, List, Any, Dict
from datetime import datetime

# --- User Schemas ---
class UserBase(BaseModel):
    full_name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    role: Optional[str] = "citizen"
    preferred_language: Optional[str] = "en"
    assigned_ward: Optional[str] = None
    assigned_municipality: Optional[str] = None
    assigned_district: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email_or_phone: str
    password: str

class UserOut(UserBase):
    id: int
    account_status: str
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    role: Optional[str] = None
    user_id: Optional[int] = None


# --- Report Schemas ---
class ReportImageOut(BaseModel):
    id: int
    file_path: str
    filename: str
    file_type: Optional[str] = None
    image_category: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class ReportTimelineOut(BaseModel):
    id: int
    actor_name: str
    actor_role: str
    event_type: str
    previous_status: Optional[str] = None
    new_status: Optional[str] = None
    public_message: str
    internal_note: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class ReportCreate(BaseModel):
    issue_category: str
    description: str
    state: str = "Andhra Pradesh"
    district: str = "Krishna"
    municipality: str = "Vijayawada Municipal Corporation"
    ward: str
    locality: str
    landmark: Optional[str] = None
    latitude: float
    longitude: float
    priority: Optional[str] = "Medium"
    anonymous: Optional[bool] = False
    reporter_name: Optional[str] = None
    reporter_phone: Optional[str] = None
    preferred_language: Optional[str] = "en"
    near_sensitive_location: Optional[bool] = False
    estimated_water_depth: Optional[str] = None
    standing_duration_days: Optional[int] = 1
    population_density: Optional[str] = "Medium (Dense Residential)"

class ReportOut(BaseModel):
    id: int
    report_id: str
    issue_category: str
    description: str
    original_language: str
    state: str
    district: str
    municipality: str
    ward: str
    locality: str
    landmark: Optional[str] = None
    latitude: float
    longitude: float
    priority: str
    status: str
    anonymous: bool
    near_sensitive_location: bool
    estimated_water_depth: Optional[str] = None
    standing_duration_days: Optional[int] = None
    population_density: Optional[str] = None
    assigned_department_id: Optional[int] = None
    assigned_officer_id: Optional[int] = None
    assigned_officer_name: Optional[str] = None
    sla_due_date: Optional[datetime] = None
    resolution_timestamp: Optional[datetime] = None
    resolution_notes: Optional[str] = None
    duplicate_of_id: Optional[str] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    images: List[ReportImageOut] = []

    model_config = ConfigDict(from_attributes=True)

class ReportDetailOut(ReportOut):
    timeline_events: List[ReportTimelineOut] = []

class ReopenReportRequest(BaseModel):
    reason: str = Field(..., min_length=5, description="Explanation why the report is being reopened")


# --- Admin Actions ---
class VerifyReportRequest(BaseModel):
    priority: Optional[str] = None
    internal_note: Optional[str] = None
    public_message: Optional[str] = "Report location and stagnant water issue verified by ward officer."

class AssignReportRequest(BaseModel):
    department_id: int
    officer_id: Optional[int] = None
    officer_name: Optional[str] = None
    internal_note: Optional[str] = None
    public_message: Optional[str] = "Dispatched sanitation and drainage team for inspection and corrective action."

class ChangeStatusRequest(BaseModel):
    status: str
    internal_note: Optional[str] = None
    public_message: Optional[str] = None

class EscalateReportRequest(BaseModel):
    target_authority: str = "Municipal Commissioner" # Municipal Commissioner or District Collector
    reason: str
    internal_note: Optional[str] = None

class ResolveReportRequest(BaseModel):
    resolution_notes: str
    internal_note: Optional[str] = None
    public_message: Optional[str] = "Issue successfully cleared: stagnant water drained, treatment/larvicide applied, and drainage channel restored."

class DuplicateReportRequest(BaseModel):
    parent_report_id: str
    reason: Optional[str] = "Marked as duplicate of existing open report in the same locality."


# --- Stats Schemas ---
class OverviewStats(BaseModel):
    total_reports: int
    pending_reports: int
    under_review_reports: int
    in_progress_reports: int
    resolved_reports: int
    overdue_reports: int
    critical_reports: int
    wards_monitored: int

class CategoryStatItem(BaseModel):
    category: str
    count: int

class WardStatItem(BaseModel):
    ward: str
    count: int
    pending: int
    resolved: int

class HotspotItem(BaseModel):
    locality: str
    ward: str
    latitude: float
    longitude: float
    total_incidents: int
    risk_level: str


# --- Department & Notifications ---
class DepartmentCreate(BaseModel):
    name: str = Field(..., min_length=3)
    municipality: str = Field(..., min_length=3)
    description: Optional[str] = None
    contact_email: Optional[EmailStr] = None
    contact_phone: Optional[str] = None

class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    municipality: Optional[str] = None
    description: Optional[str] = None
    contact_email: Optional[EmailStr] = None
    contact_phone: Optional[str] = None
    active: Optional[bool] = None

class DepartmentOut(BaseModel):
    id: int
    name: str
    municipality: str
    description: Optional[str] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    active: bool

    model_config = ConfigDict(from_attributes=True)

class NotificationOut(BaseModel):
    id: int
    report_id: Optional[str] = None
    notification_type: str
    title: str
    message: str
    is_read: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class IntegrationConfigOut(BaseModel):
    id: int
    provider_name: str
    integration_type: str
    enabled: bool
    status_label: str
    endpoint_url: Optional[str] = None
    last_sync_at: Optional[datetime] = None
    last_error: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
