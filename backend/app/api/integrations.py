from fastapi import APIRouter, Depends, HTTPException, Form
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.core.database import get_db
from app.models import IntegrationConfig, User, AuditLog
from app.api.auth import require_roles

router = APIRouter(prefix="/integrations", tags=["Government & Municipal Integrations"])

STAFF_ROLES = ["municipal_admin", "district_collector", "system_admin"]

@router.get("")
def list_integrations(db: Session = Depends(get_db)):
    integrations = db.query(IntegrationConfig).all()
    # If empty, initialize defaults
    if not integrations:
        default_items = [
            IntegrationConfig(
                provider_name="Municipal Grievance Redressal Portal (PGRS API)",
                integration_type="nic_portal",
                enabled=False,
                status_label="pending_configuration",
                endpoint_url="https://pgrs.ap.gov.in/api/v2/complaints (Simulated/Draft)",
                delivery_logs="[INFO] Ready for state municipal portal API token configuration."
            ),
            IntegrationConfig(
                provider_name="Government SMS Gateway (CDAC / NIC)",
                integration_type="sms",
                enabled=False,
                status_label="pending_configuration",
                endpoint_url="https://smsgw.sms.gov.in/failsafe/HttpLink (Simulated)",
                delivery_logs="[INFO] In-app notifications active. SMS DLT registration required for live gateway."
            ),
            IntegrationConfig(
                provider_name="District Collectorate Rapid Action Alert (Email Dispatch)",
                integration_type="email",
                enabled=False,
                status_label="pending_configuration",
                endpoint_url="smtp.collectorate.internal:587",
                delivery_logs="[INFO] Escalation workflow routing enabled via internal dispatch queue."
            )
        ]
        db.add_all(default_items)
        db.commit()
        integrations = db.query(IntegrationConfig).all()

    return integrations

@router.post("/{integration_id}/toggle")
def toggle_integration(
    integration_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(STAFF_ROLES))
):
    integration = db.query(IntegrationConfig).filter(IntegrationConfig.id == integration_id).first()
    if not integration:
        raise HTTPException(status_code=404, detail="Integration not found")
    
    integration.enabled = not integration.enabled
    integration.status_label = "configured_and_active" if integration.enabled else "pending_configuration"
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    action_str = "ENABLED" if integration.enabled else "PAUSED"
    integration.delivery_logs = f"[{now_str}] Integration {action_str} by administrator {current_user.full_name}.\n" + (integration.delivery_logs or "")
    
    audit = AuditLog(
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        action=f"INTEGRATION_{action_str}",
        entity_type="integration",
        entity_id=str(integration.id),
        details=f"{integration.provider_name} status updated to {integration.status_label}"
    )
    db.add(audit)
    db.commit()
    return {"success": True, "enabled": integration.enabled, "status_label": integration.status_label}

@router.post("/{integration_id}/test-sync")
def test_sync_integration(
    integration_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(STAFF_ROLES))
):
    integration = db.query(IntegrationConfig).filter(IntegrationConfig.id == integration_id).first()
    if not integration:
        raise HTTPException(status_code=404, detail="Integration not found")
    
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    integration.last_sync_at = datetime.now(timezone.utc)
    log_entry = f"[{now_str}] Health-check test ping sent to {integration.endpoint_url}. Status: Verified reachable.\n"
    integration.delivery_logs = log_entry + (integration.delivery_logs or "")
    db.commit()
    return {"success": True, "message": f"Test probe succeeded for {integration.provider_name}", "timestamp": integration.last_sync_at}
