from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.database import get_db
from app.models import TenantProfile, User, UserRole
from app.schemas import TenantProfileIn, TenantProfileOut

router = APIRouter(prefix="/api/profile", tags=["profile"])


@router.get("/me", response_model=TenantProfileOut)
def get_my_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.tenant)),
):
    profile = db.query(TenantProfile).filter(TenantProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Tenant profile not found")
    return profile


@router.post("/me", response_model=TenantProfileOut, status_code=status.HTTP_201_CREATED)
def create_or_update_profile(
    payload: TenantProfileIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.tenant)),
):
    profile = db.query(TenantProfile).filter(TenantProfile.user_id == current_user.id).first()
    if profile:
        for key, value in payload.model_dump().items():
            setattr(profile, key, value)
    else:
        profile = TenantProfile(user_id=current_user.id, **payload.model_dump())
        db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile
