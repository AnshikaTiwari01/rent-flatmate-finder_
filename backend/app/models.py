import enum
from datetime import datetime

from sqlalchemy import (
    JSON,
    Date,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class UserRole(str, enum.Enum):
    tenant = "tenant"
    owner = "owner"
    admin = "admin"


class ListingStatus(str, enum.Enum):
    active = "active"
    filled = "filled"


class InterestStatus(str, enum.Enum):
    pending = "pending"
    accepted = "accepted"
    declined = "declined"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), nullable=False)
    is_active: Mapped[bool] = mapped_column(default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    tenant_profile = relationship("TenantProfile", back_populates="user", uselist=False)
    listings = relationship("Listing", back_populates="owner")
    sent_messages = relationship("Message", back_populates="sender")
    interest_requests = relationship("InterestRequest", back_populates="tenant")


class TenantProfile(Base):
    __tablename__ = "tenant_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True, nullable=False)
    preferred_location: Mapped[str] = mapped_column(String(255), nullable=False)
    budget_min: Mapped[float] = mapped_column(Float, nullable=False)
    budget_max: Mapped[float] = mapped_column(Float, nullable=False)
    move_in_date: Mapped[datetime | None] = mapped_column(Date, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="tenant_profile")


class Listing(Base):
    __tablename__ = "listings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    location: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    rent: Mapped[float] = mapped_column(Float, nullable=False, index=True)
    available_from: Mapped[datetime | None] = mapped_column(Date, nullable=True)
    room_type: Mapped[str] = mapped_column(String(100), nullable=False)
    furnishing: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="")
    photos: Mapped[list] = mapped_column(JSON, default=list)
    status: Mapped[ListingStatus] = mapped_column(Enum(ListingStatus), default=ListingStatus.active)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="listings")
    compatibility_scores = relationship("CompatibilityScore", back_populates="listing")
    interest_requests = relationship("InterestRequest", back_populates="listing")


class CompatibilityScore(Base):
    __tablename__ = "compatibility_scores"
    __table_args__ = (UniqueConstraint("tenant_id", "listing_id", name="uq_tenant_listing"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    tenant_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    listing_id: Mapped[int] = mapped_column(ForeignKey("listings.id"), nullable=False, index=True)
    score: Mapped[float] = mapped_column(Float, nullable=False)
    explanation: Mapped[str] = mapped_column(Text, nullable=False)
    scoring_method: Mapped[str] = mapped_column(String(20), default="llm")
    computed_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    listing = relationship("Listing", back_populates="compatibility_scores")


class InterestRequest(Base):
    __tablename__ = "interest_requests"
    __table_args__ = (UniqueConstraint("tenant_id", "listing_id", name="uq_interest_tenant_listing"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    tenant_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    listing_id: Mapped[int] = mapped_column(ForeignKey("listings.id"), nullable=False, index=True)
    status: Mapped[InterestStatus] = mapped_column(Enum(InterestStatus), default=InterestStatus.pending)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    tenant = relationship("User", back_populates="interest_requests")
    listing = relationship("Listing", back_populates="interest_requests")
    messages = relationship("Message", back_populates="interest_request", order_by="Message.created_at")


class Message(Base):
    __tablename__ = "messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    interest_request_id: Mapped[int] = mapped_column(ForeignKey("interest_requests.id"), nullable=False, index=True)
    sender_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    interest_request = relationship("InterestRequest", back_populates="messages")
    sender = relationship("User", back_populates="sent_messages")
