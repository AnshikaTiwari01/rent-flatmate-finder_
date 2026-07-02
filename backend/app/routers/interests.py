from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.config import settings
from app.database import get_db
from app.models import (
    CompatibilityScore,
    InterestRequest,
    InterestStatus,
    Listing,
    ListingStatus,
    User,
    UserRole,
)
from app.schemas import InterestCreate, InterestDecision, InterestOut
from app.services.email import notify_owner_high_interest, notify_tenant_interest_decision

router = APIRouter(prefix="/api/interests", tags=["interests"])


def _interest_to_out(
    interest: InterestRequest,
    tenant_name: str | None = None,
    listing_title: str | None = None,
    score: float | None = None,
) -> InterestOut:
    return InterestOut(
        id=interest.id,
        tenant_id=interest.tenant_id,
        tenant_name=tenant_name,
        listing_id=interest.listing_id,
        listing_title=listing_title,
        status=interest.status.value,
        compatibility_score=score,
        created_at=interest.created_at,
        updated_at=interest.updated_at,
    )


@router.post("", response_model=InterestOut, status_code=status.HTTP_201_CREATED)
async def express_interest(
    payload: InterestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.tenant)),
):
    listing = db.get(Listing, payload.listing_id)
    if not listing or listing.status != ListingStatus.active:
        raise HTTPException(status_code=404, detail="Listing not available")

    existing = (
        db.query(InterestRequest)
        .filter(
            InterestRequest.tenant_id == current_user.id,
            InterestRequest.listing_id == payload.listing_id,
        )
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Interest already submitted")

    score = (
        db.query(CompatibilityScore)
        .filter(
            CompatibilityScore.tenant_id == current_user.id,
            CompatibilityScore.listing_id == payload.listing_id,
        )
        .first()
    )

    interest = InterestRequest(tenant_id=current_user.id, listing_id=payload.listing_id)
    db.add(interest)
    db.commit()
    db.refresh(interest)

    owner = db.get(User, listing.owner_id)
    if owner and score and score.score >= settings.high_score_threshold:
        await notify_owner_high_interest(
            owner.email,
            current_user.full_name,
            listing.title,
            score.score,
        )

    return _interest_to_out(
        interest,
        tenant_name=current_user.full_name,
        listing_title=listing.title,
        score=score.score if score else None,
    )


@router.get("/mine", response_model=list[InterestOut])
def my_interests(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.tenant)),
):
    interests = (
        db.query(InterestRequest)
        .filter(InterestRequest.tenant_id == current_user.id)
        .order_by(InterestRequest.created_at.desc())
        .all()
    )
    results = []
    for interest in interests:
        listing = db.get(Listing, interest.listing_id)
        score = (
            db.query(CompatibilityScore)
            .filter(
                CompatibilityScore.tenant_id == current_user.id,
                CompatibilityScore.listing_id == interest.listing_id,
            )
            .first()
        )
        results.append(
            _interest_to_out(
                interest,
                tenant_name=current_user.full_name,
                listing_title=listing.title if listing else None,
                score=score.score if score else None,
            )
        )
    return results


@router.get("/incoming", response_model=list[InterestOut])
def incoming_interests(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.owner)),
):
    interests = (
        db.query(InterestRequest)
        .join(Listing, InterestRequest.listing_id == Listing.id)
        .filter(Listing.owner_id == current_user.id)
        .order_by(InterestRequest.created_at.desc())
        .all()
    )
    results = []
    for interest in interests:
        tenant = db.get(User, interest.tenant_id)
        listing = db.get(Listing, interest.listing_id)
        score = (
            db.query(CompatibilityScore)
            .filter(
                CompatibilityScore.tenant_id == interest.tenant_id,
                CompatibilityScore.listing_id == interest.listing_id,
            )
            .first()
        )
        results.append(
            _interest_to_out(
                interest,
                tenant_name=tenant.full_name if tenant else None,
                listing_title=listing.title if listing else None,
                score=score.score if score else None,
            )
        )
    return results


@router.patch("/{interest_id}/decision", response_model=InterestOut)
async def decide_interest(
    interest_id: int,
    payload: InterestDecision,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.owner)),
):
    interest = db.get(InterestRequest, interest_id)
    if not interest:
        raise HTTPException(status_code=404, detail="Interest request not found")

    listing = db.get(Listing, interest.listing_id)
    if not listing or listing.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not allowed")

    if interest.status != InterestStatus.pending:
        raise HTTPException(status_code=400, detail="Interest already decided")

    interest.status = InterestStatus(payload.decision)
    db.commit()
    db.refresh(interest)

    tenant = db.get(User, interest.tenant_id)
    if tenant:
        await notify_tenant_interest_decision(tenant.email, listing.title, payload.decision)

    score = (
        db.query(CompatibilityScore)
        .filter(
            CompatibilityScore.tenant_id == interest.tenant_id,
            CompatibilityScore.listing_id == interest.listing_id,
        )
        .first()
    )

    return _interest_to_out(
        interest,
        tenant_name=tenant.full_name if tenant else None,
        listing_title=listing.title,
        score=score.score if score else None,
    )
