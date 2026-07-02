from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.config import settings
from app.database import get_db
from app.models import CompatibilityScore, Listing, TenantProfile, User, UserRole
from app.schemas import CompatibilityOut
from app.services.scoring import COMPATIBILITY_PROMPT, compute_compatibility

router = APIRouter(prefix="/api/compatibility", tags=["compatibility"])


@router.get("/prompt-template")
def get_prompt_template():
    return {
        "prompt": COMPATIBILITY_PROMPT,
        "example_input": {
            "listing": {
                "title": "Sunny 1BHK in Koramangala",
                "location": "Koramangala, Bangalore",
                "rent": 18000,
                "room_type": "1BHK",
                "furnishing": "Semi-furnished",
            },
            "profile": {
                "preferred_location": "Koramangala Bangalore",
                "budget_min": 15000,
                "budget_max": 22000,
                "move_in_date": "2026-08-01",
            },
        },
        "example_output": {
            "score": 88,
            "explanation": "Strong location overlap and rent fits comfortably within the tenant budget range.",
        },
    }


@router.get("/{listing_id}", response_model=CompatibilityOut)
def get_compatibility(
    listing_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.tenant)),
):
    listing = db.get(Listing, listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")

    profile = db.query(TenantProfile).filter(TenantProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=400, detail="Create your tenant profile first")

    existing = (
        db.query(CompatibilityScore)
        .filter(
            CompatibilityScore.tenant_id == current_user.id,
            CompatibilityScore.listing_id == listing_id,
        )
        .first()
    )
    if existing:
        return existing

    score_value, explanation, method = compute_compatibility(profile, listing)
    score = CompatibilityScore(
        tenant_id=current_user.id,
        listing_id=listing_id,
        score=score_value,
        explanation=explanation,
        scoring_method=method,
    )
    db.add(score)
    db.commit()
    db.refresh(score)
    return score


@router.get("/config/threshold")
def get_threshold():
    return {"high_score_threshold": settings.high_score_threshold}
