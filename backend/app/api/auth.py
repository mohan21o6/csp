from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from typing import Optional, List

from app.core.database import get_db
from app.core.security import verify_password, get_password_hash, create_access_token, decode_access_token
from app.models import User, AuditLog
from app.schemas import UserCreate, UserLogin, UserOut, Token

router = APIRouter(prefix="/auth", tags=["Authentication"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/token", auto_error=False)

def get_current_user(token: Optional[str] = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> Optional[User]:
    if not token:
        return None
    payload = decode_access_token(token)
    if not payload:
        return None
    user_id = payload.get("user_id")
    if not user_id:
        return None
    user = db.query(User).filter(User.id == user_id, User.account_status == "active").first()
    return user

def require_auth(current_user: Optional[User] = Depends(get_current_user)) -> User:
    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please log in to proceed.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return current_user

def require_roles(allowed_roles: List[str]):
    def role_checker(current_user: User = Depends(require_auth)) -> User:
        if current_user.role not in allowed_roles and current_user.role != "system_admin":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required role in {allowed_roles}, your role is '{current_user.role}'."
            )
        return current_user
    return role_checker


@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    # Check if email already registered
    if user_in.email:
        existing = db.query(User).filter(User.email == user_in.email).first()
        if existing:
            raise HTTPException(status_code=400, detail="An account with this email already exists.")
    
    if user_in.phone:
        existing_phone = db.query(User).filter(User.phone == user_in.phone).first()
        if existing_phone:
            raise HTTPException(status_code=400, detail="An account with this phone number already exists.")

    new_user = User(
        full_name=user_in.full_name,
        email=user_in.email,
        phone=user_in.phone,
        password_hash=get_password_hash(user_in.password),
        role=user_in.role or "citizen",
        preferred_language=user_in.preferred_language or "en",
        assigned_ward=user_in.assigned_ward,
        assigned_municipality=user_in.assigned_municipality,
        assigned_district=user_in.assigned_district,
        account_status="active"
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Log audit
    log = AuditLog(
        actor_id=new_user.id,
        actor_name=new_user.full_name,
        actor_role=new_user.role,
        action="USER_REGISTERED",
        entity_type="user",
        entity_id=str(new_user.id),
        details=f"User {new_user.full_name} registered as {new_user.role}"
    )
    db.add(log)
    db.commit()

    token = create_access_token(data={"sub": new_user.email or new_user.phone or str(new_user.id), "user_id": new_user.id, "role": new_user.role})
    return {"access_token": token, "token_type": "bearer", "user": new_user}


@router.post("/login", response_model=Token)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    identity = login_data.email_or_phone.strip()
    user = db.query(User).filter(
        (User.email == identity) | (User.phone == identity)
    ).first()

    if not user or not verify_password(login_data.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email/phone or password.")

    if user.account_status != "active":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated. Contact system admin.")

    token = create_access_token(data={"sub": user.email or user.phone or str(user.id), "user_id": user.id, "role": user.role})
    
    # Audit log
    audit = AuditLog(
        actor_id=user.id,
        actor_name=user.full_name,
        actor_role=user.role,
        action="USER_LOGIN",
        entity_type="user",
        entity_id=str(user.id),
        details="User logged in successfully"
    )
    db.add(audit)
    db.commit()

    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/token")
def oauth_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """OAuth2 password form compatible endpoint"""
    user = db.query(User).filter(
        (User.email == form_data.username) | (User.phone == form_data.username)
    ).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect username or password")
    
    token = create_access_token(data={"sub": user.email or str(user.id), "user_id": user.id, "role": user.role})
    return {"access_token": token, "token_type": "bearer"}


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(require_auth)):
    return current_user


@router.get("/demo-accounts")
def get_demo_accounts():
    """Returns sample demo accounts with roles for easy testing and review"""
    return [
        {
            "role": "Citizen",
            "email": "citizen@stagnisafe.org",
            "password": "Password123!",
            "description": "Standard citizen user to report & track issues"
        },
        {
            "role": "Ward Officer",
            "email": "ward.officer@stagnisafe.org",
            "password": "Password123!",
            "description": "Ward 12 Inspector (Banjara Hills) - verifies & dispatches teams"
        },
        {
            "role": "Municipal Staff / Commissioner",
            "email": "municipal.admin@stagnisafe.org",
            "password": "Password123!",
            "description": "GHMC Sanitation In-Charge - monitors all wards and departments"
        },
        {
            "role": "District Collector",
            "email": "collector@stagnisafe.org",
            "password": "Password123!",
            "description": "District Administration - high-level oversight & recurring hotspots"
        }
    ]
