from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator


class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=2, max_length=255)
    role: Literal["tenant", "owner"]


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_id: int
    full_name: str


class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    role: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TenantProfileIn(BaseModel):
    preferred_location: str = Field(min_length=2, max_length=255)
    budget_min: float = Field(gt=0)
    budget_max: float = Field(gt=0)
    move_in_date: date | None = None

    @field_validator("budget_max")
    @classmethod
    def budget_range_valid(cls, budget_max: float, info):
        budget_min = info.data.get("budget_min")
        if budget_min is not None and budget_max < budget_min:
            raise ValueError("budget_max must be greater than or equal to budget_min")
        return budget_max


class TenantProfileOut(TenantProfileIn):
    id: int
    user_id: int
    updated_at: datetime

    model_config = {"from_attributes": True}


class ListingCreate(BaseModel):
    title: str = Field(min_length=3, max_length=255)
    location: str = Field(min_length=2, max_length=255)
    rent: float = Field(gt=0)
    available_from: date | None = None
    room_type: str = Field(min_length=2, max_length=100)
    furnishing: str = Field(min_length=2, max_length=100)
    description: str = Field(default="", max_length=2000)
    photos: list[str] = Field(default_factory=list)


class ListingUpdate(BaseModel):
    title: str | None = None
    location: str | None = None
    rent: float | None = Field(default=None, gt=0)
    available_from: date | None = None
    room_type: str | None = None
    furnishing: str | None = None
    description: str | None = None
    photos: list[str] | None = None
    status: Literal["active", "filled"] | None = None


class ListingOut(BaseModel):
    id: int
    owner_id: int
    owner_name: str | None = None
    title: str
    location: str
    rent: float
    available_from: date | None
    room_type: str
    furnishing: str
    description: str
    photos: list[str]
    status: str
    created_at: datetime
    compatibility_score: float | None = None
    compatibility_explanation: str | None = None

    model_config = {"from_attributes": True}


class CompatibilityOut(BaseModel):
    tenant_id: int
    listing_id: int
    score: float
    explanation: str
    scoring_method: str
    computed_at: datetime

    model_config = {"from_attributes": True}


class InterestCreate(BaseModel):
    listing_id: int


class InterestOut(BaseModel):
    id: int
    tenant_id: int
    tenant_name: str | None = None
    listing_id: int
    listing_title: str | None = None
    status: str
    compatibility_score: float | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class InterestDecision(BaseModel):
    decision: Literal["accepted", "declined"]


class MessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=2000)


class MessageOut(BaseModel):
    id: int
    interest_request_id: int
    sender_id: int
    sender_name: str | None = None
    content: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AdminStats(BaseModel):
    total_users: int
    total_tenants: int
    total_owners: int
    total_listings: int
    active_listings: int
    filled_listings: int
    total_interests: int
    pending_interests: int
    accepted_interests: int
    total_messages: int


class AdminUserUpdate(BaseModel):
    is_active: bool | None = None


class AdminListingUpdate(BaseModel):
    status: Literal["active", "filled"] | None = None
