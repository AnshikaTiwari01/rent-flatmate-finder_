from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.config import settings
from app.database import get_db
from app.models import CompatibilityScore, Listing, ListingStatus, TenantProfile, User, UserRole
from app.schemas import ListingCreate, ListingOut, ListingUpdate
from app.services.scoring import compute_compatibility

router = APIRouter(prefix="/api/listings", tags=["listings"])


def _listing_to_out(
    listing: Listing,
    owner_name: str | None = None,
    score: CompatibilityScore | None = None,
) -> ListingOut:
    return ListingOut(
        id=listing.id,
        owner_id=listing.owner_id,
        owner_name=owner_name,
        title=listing.title,
        location=listing.location,
        rent=listing.rent,
        available_from=listing.available_from,
        room_type=listing.room_type,
        furnishing=listing.furnishing,
        description=listing.description,
        photos=listing.photos or [],
        status=listing.status.value,
        created_at=listing.created_at,
        compatibility_score=score.score if score else None,
        compatibility_explanation=score.explanation if score else None,
    )


def _get_or_create_score(db: Session, tenant: User, listing: Listing) -> CompatibilityScore:
    existing = (
        db.query(CompatibilityScore)
        .filter(
            CompatibilityScore.tenant_id == tenant.id,
            CompatibilityScore.listing_id == listing.id,
        )
        .first()
    )
    if existing:
        return existing

    profile = db.query(TenantProfile).filter(TenantProfile.user_id == tenant.id).first()
    if not profile:
        raise HTTPException(status_code=400, detail="Create your tenant profile first")

    score_value, explanation, method = compute_compatibility(profile, listing)
    score = CompatibilityScore(
        tenant_id=tenant.id,
        listing_id=listing.id,
        score=score_value,
        explanation=explanation,
        scoring_method=method,
    )
    db.add(score)
    db.commit()
    db.refresh(score)
    return score


@router.post("", response_model=ListingOut, status_code=status.HTTP_201_CREATED)
def create_listing(
    payload: ListingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.owner)),
):
    listing = Listing(owner_id=current_user.id, **payload.model_dump())
    db.add(listing)
    db.commit()
    db.refresh(listing)
    return _listing_to_out(listing, owner_name=current_user.full_name)


@router.get("/mine", response_model=list[ListingOut])
def my_listings(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.owner)),
):
    listings = db.query(Listing).filter(Listing.owner_id == current_user.id).order_by(Listing.created_at.desc()).all()
    return [_listing_to_out(item, owner_name=current_user.full_name) for item in listings]


@router.get("/browse", response_model=list[ListingOut])
def browse_listings(
    location: str | None = Query(default=None),
    budget_min: float | None = Query(default=None, ge=0),
    budget_max: float | None = Query(default=None, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.tenant)),
):
    query = db.query(Listing).filter(Listing.status == ListingStatus.active)
    if location:
        query = query.filter(Listing.location.ilike(f"%{location}%"))
    if budget_min is not None:
        query = query.filter(Listing.rent >= budget_min)
    if budget_max is not None:
        query = query.filter(Listing.rent <= budget_max)

    listings = query.all()
    results: list[ListingOut] = []
    for listing in listings:
        owner = db.get(User, listing.owner_id)
        score = _get_or_create_score(db, current_user, listing)
        results.append(_listing_to_out(listing, owner_name=owner.full_name if owner else None, score=score))

    results.sort(key=lambda item: item.compatibility_score or 0, reverse=True)
    return results


@router.get("/{listing_id}", response_model=ListingOut)
def get_listing(
    listing_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.tenant, UserRole.owner, UserRole.admin)),
):
    listing = db.get(Listing, listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")

    owner = db.get(User, listing.owner_id)
    score = None
    if current_user.role == UserRole.tenant:
        score = _get_or_create_score(db, current_user, listing)

    return _listing_to_out(listing, owner_name=owner.full_name if owner else None, score=score)


@router.patch("/{listing_id}", response_model=ListingOut)
def update_listing(
    listing_id: int,
    payload: ListingUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.owner)),
):
    listing = db.get(Listing, listing_id)
    if not listing or listing.owner_id != current_user.id:
        raise HTTPException(status_code=404, detail="Listing not found")

    data = payload.model_dump(exclude_unset=True)
    if "status" in data:
        data["status"] = ListingStatus(data["status"])
    for key, value in data.items():
        setattr(listing, key, value)

    db.commit()
    db.refresh(listing)
    return _listing_to_out(listing, owner_name=current_user.full_name)


@router.post("/{listing_id}/photos", response_model=ListingOut)
async def upload_photo(
    listing_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.owner)),
):
    listing = db.get(Listing, listing_id)
    if not listing or listing.owner_id != current_user.id:
        raise HTTPException(status_code=404, detail="Listing not found")

    if file.content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, or WEBP images allowed")

    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    suffix = file.filename.split(".")[-1] if file.filename and "." in file.filename else "jpg"
    filename = f"listing_{listing_id}_{len(listing.photos or []) + 1}.{suffix}"
    destination = settings.upload_dir / filename

    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image must be under 5MB")
    destination.write_bytes(content)

    photos = list(listing.photos or [])
    photos.append(f"/uploads/{filename}")
    listing.photos = photos
    db.commit()
    db.refresh(listing)
    return _listing_to_out(listing, owner_name=current_user.full_name)
