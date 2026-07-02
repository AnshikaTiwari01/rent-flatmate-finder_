# Database Schema

## Entity Relationship Overview

```
users (1) ── (0..1) tenant_profiles
users (1) ── (*) listings [as owner]
users (1) ── (*) interest_requests [as tenant]
users (1) ── (*) messages [as sender]

listings (1) ── (*) compatibility_scores
listings (1) ── (*) interest_requests

interest_requests (1) ── (*) messages
```

## Tables

### users
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| email | VARCHAR(255) UNIQUE | |
| full_name | VARCHAR(255) | |
| hashed_password | VARCHAR(255) | bcrypt |
| role | ENUM | tenant, owner, admin |
| is_active | BOOLEAN | default true |
| created_at | DATETIME | |

### tenant_profiles
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| user_id | INTEGER FK → users.id | UNIQUE |
| preferred_location | VARCHAR(255) | |
| budget_min | FLOAT | |
| budget_max | FLOAT | |
| move_in_date | DATE | nullable |
| updated_at | DATETIME | |

### listings
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| owner_id | INTEGER FK → users.id | |
| title | VARCHAR(255) | |
| location | VARCHAR(255) | indexed |
| rent | FLOAT | indexed |
| available_from | DATE | nullable |
| room_type | VARCHAR(100) | |
| furnishing | VARCHAR(100) | |
| description | TEXT | |
| photos | JSON | array of URLs |
| status | ENUM | active, filled |
| created_at | DATETIME | |

### compatibility_scores
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| tenant_id | INTEGER FK → users.id | |
| listing_id | INTEGER FK → listings.id | |
| score | FLOAT | 0–100 |
| explanation | TEXT | |
| scoring_method | VARCHAR(20) | llm or rule_based |
| computed_at | DATETIME | |
| UNIQUE(tenant_id, listing_id) | | prevents recompute |

### interest_requests
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| tenant_id | INTEGER FK → users.id | |
| listing_id | INTEGER FK → listings.id | |
| status | ENUM | pending, accepted, declined |
| created_at | DATETIME | |
| updated_at | DATETIME | |
| UNIQUE(tenant_id, listing_id) | | |

### messages
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| interest_request_id | INTEGER FK → interest_requests.id | |
| sender_id | INTEGER FK → users.id | |
| content | TEXT | max 2000 chars |
| created_at | DATETIME | |

## Indexes & Constraints

- Unique email per user
- One tenant profile per tenant user
- One compatibility score per tenant-listing pair
- One interest request per tenant-listing pair
- Chat only allowed when interest status = accepted
