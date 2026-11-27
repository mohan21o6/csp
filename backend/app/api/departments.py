from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import Department, User, AuditLog
from app.schemas import DepartmentOut, DepartmentCreate, DepartmentUpdate
from app.api.auth import require_roles
from typing import List

router = APIRouter(prefix="/departments", tags=["Departments & Field Officers"])

ADMIN_ROLES = ["municipal_admin", "district_collector", "system_admin"]

@router.get("", response_model=List[DepartmentOut])
def list_departments(db: Session = Depends(get_db)):
    return db.query(Department).all()

@router.post("", response_model=DepartmentOut, status_code=status.HTTP_201_CREATED)
def create_department(
    dept_in: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(ADMIN_ROLES))
):
    existing = db.query(Department).filter(
        Department.name == dept_in.name,
        Department.municipality == dept_in.municipality
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="A department with this name already exists in this municipality.")

    new_dept = Department(
        name=dept_in.name,
        municipality=dept_in.municipality,
        description=dept_in.description,
        contact_email=dept_in.contact_email,
        contact_phone=dept_in.contact_phone,
        active=True
    )
    db.add(new_dept)
    db.commit()
    db.refresh(new_dept)

    # Audit log
    audit = AuditLog(
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        action="DEPARTMENT_CREATED",
        entity_type="department",
        entity_id=str(new_dept.id),
        details=f"Created department: {new_dept.name} ({new_dept.municipality})"
    )
    db.add(audit)
    db.commit()

    return new_dept

@router.put("/{department_id}", response_model=DepartmentOut)
def update_department(
    department_id: int,
    dept_update: DepartmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(ADMIN_ROLES))
):
    dept = db.query(Department).filter(Department.id == department_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found.")

    if dept_update.name is not None:
        dept.name = dept_update.name
    if dept_update.municipality is not None:
        dept.municipality = dept_update.municipality
    if dept_update.description is not None:
        dept.description = dept_update.description
    if dept_update.contact_email is not None:
        dept.contact_email = dept_update.contact_email
    if dept_update.contact_phone is not None:
        dept.contact_phone = dept_update.contact_phone
    if dept_update.active is not None:
        dept.active = dept_update.active

    db.commit()
    db.refresh(dept)
    return dept

@router.post("/{department_id}/toggle", response_model=DepartmentOut)
def toggle_department_status(
    department_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(ADMIN_ROLES))
):
    dept = db.query(Department).filter(Department.id == department_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found.")

    dept.active = not dept.active
    db.commit()
    db.refresh(dept)
    return dept

@router.get("/officers")
def list_officers(db: Session = Depends(get_db)):
    officers = db.query(User).filter(
        User.role.in_(["ward_officer", "municipal_staff", "municipal_admin", "district_collector"])
    ).all()
    return [
        {
            "id": u.id,
            "full_name": u.full_name,
            "role": u.role,
            "assigned_ward": u.assigned_ward,
            "assigned_municipality": u.assigned_municipality,
            "assigned_district": u.assigned_district,
            "email": u.email,
            "phone": u.phone,
            "account_status": u.account_status
        }
        for u in officers
    ]
