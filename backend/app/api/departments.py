from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models import Department, User
from app.schemas import DepartmentOut
from typing import List

router = APIRouter(prefix="/departments", tags=["Departments & Field Officers"])

@router.get("", response_model=List[DepartmentOut])
def list_departments(db: Session = Depends(get_db)):
    return db.query(Department).filter(Department.active == True).all()

@router.get("/officers")
def list_officers(db: Session = Depends(get_db)):
    officers = db.query(User).filter(
        User.role.in_(["ward_officer", "municipal_staff", "municipal_admin"])
    ).all()
    return [
        {
            "id": u.id,
            "full_name": u.full_name,
            "role": u.role,
            "assigned_ward": u.assigned_ward,
            "email": u.email,
            "phone": u.phone
        }
        for u in officers
    ]
