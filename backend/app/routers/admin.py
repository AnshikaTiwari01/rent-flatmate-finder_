from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth import hash_password, require_roles
from app.database import get_db
from app.models import InterestRequest, Listing, ListingStatus, Message, User, UserRole
from app.schemas import AdminListingUpdate, AdminStats, AdminUserUpdate, ListingOut, UserOut

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/stats", response_model=AdminStats)
def platform_stats(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin)),
):
    users = db.query(User).all()
    listings = db.query(Listing).all()
    interests = db.query(InterestRequest).all()
    messages = db.query(Message).count()

    return AdminStats(
        total_users=len(users),
        total_tenants=sum(1 for u in users if u.role == UserRole.tenant),
        total_owners=sum(1 for u in users if u.role == UserRole.owner),
        total_listings=len(listings),
        active_listings=sum(1 for l in listings if l.status == ListingStatus.active),
        filled_listings=sum(1 for l in listings if l.status == ListingStatus.filled),
        total_interests=len(interests),
        pending_interests=sum(1 for i in interests if i.status.value == "pending"),
        accepted_interests=sum(1 for i in interests if i.status.value == "accepted"),
        total_messages=messages,
    )


@router.get("/users", response_model=list[UserOut])
def list_users(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin)),
):
    return db.query(User).order_by(User.created_at.desc()).all()


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    payload: AdminUserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.admin)),
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == current_user.id and payload.is_active is False:
        raise HTTPException(status_code=400, detail="Cannot deactivate your own admin account")

    if payload.is_active is not None:
        user.is_active = payload.is_active
    db.commit()
    db.refresh(user)
    return user


@router.get("/listings", response_model=list[ListingOut])
def list_all_listings(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin)),
):
    listings = db.query(Listing).order_by(Listing.created_at.desc()).all()
    results = []
    for listing in listings:
        owner = db.get(User, listing.owner_id)
        results.append(
            ListingOut(
                id=listing.id,
                owner_id=listing.owner_id,
                owner_name=owner.full_name if owner else None,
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
            )
        )
    return results


@router.patch("/listings/{listing_id}", response_model=ListingOut)
def admin_update_listing(
    listing_id: int,
    payload: AdminListingUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin)),
):
    listing = db.get(Listing, listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    if payload.status:
        listing.status = ListingStatus(payload.status)
    db.commit()
    db.refresh(listing)
    owner = db.get(User, listing.owner_id)
    return ListingOut(
        id=listing.id,
        owner_id=listing.owner_id,
        owner_name=owner.full_name if owner else None,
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
    )


def seed_admin(db: Session):
    admin_email = "admin@rentflatmate.local"
    existing = db.query(User).filter(User.email == admin_email).first()
    if existing:
        return
    admin = User(
        email=admin_email,
        full_name="Platform Admin",
        hashed_password=hash_password("Admin@12345"),
        role=UserRole.admin,
    )
    db.add(admin)
    db.commit()
