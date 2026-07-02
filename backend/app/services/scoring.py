import json
import logging
import re

import google.generativeai as genai

from app.config import settings
from app.models import Listing, TenantProfile

logger = logging.getLogger(__name__)

COMPATIBILITY_PROMPT = (
    "Given this room listing: {listing} and this tenant profile: {profile}, "
    "compute a compatibility score from 0 to 100 based on budget and location match. "
    'Return JSON: {{ "score": number, "explanation": string }}'
)


def _normalize_location(value: str) -> str:
    return re.sub(r"[^a-z0-9\s]", "", value.lower()).strip()


def _location_similarity(tenant_location: str, listing_location: str) -> float:
    tenant_tokens = set(_normalize_location(tenant_location).split())
    listing_tokens = set(_normalize_location(listing_location).split())
    if not tenant_tokens or not listing_tokens:
        return 0.0
    overlap = tenant_tokens & listing_tokens
    return len(overlap) / max(len(tenant_tokens), len(listing_tokens))


def rule_based_score(profile: TenantProfile, listing: Listing) -> tuple[float, str]:
    location_score = _location_similarity(profile.preferred_location, listing.location) * 100

    if profile.budget_min <= listing.rent <= profile.budget_max:
        budget_score = 100.0
        budget_note = "Rent fits perfectly within your budget range."
    elif listing.rent < profile.budget_min:
        gap_ratio = (profile.budget_min - listing.rent) / max(profile.budget_min, 1)
        budget_score = max(70.0, 100 - gap_ratio * 40)
        budget_note = "Rent is below your minimum budget — great value if location works."
    else:
        gap_ratio = (listing.rent - profile.budget_max) / max(profile.budget_max, 1)
        budget_score = max(0.0, 100 - gap_ratio * 120)
        budget_note = "Rent exceeds your maximum budget."

    score = round(location_score * 0.55 + budget_score * 0.45, 1)
    explanation = (
        f"Rule-based match: location alignment {location_score:.0f}/100. {budget_note} "
        f"Overall compatibility {score}/100."
    )
    return score, explanation


def _parse_llm_json(text: str) -> dict | None:
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match:
            try:
                return json.loads(match.group())
            except json.JSONDecodeError:
                return None
    return None


def llm_score(profile: TenantProfile, listing: Listing) -> tuple[float, str] | None:
    if not settings.gemini_api_key:
        return None

    listing_payload = {
        "title": listing.title,
        "location": listing.location,
        "rent": listing.rent,
        "room_type": listing.room_type,
        "furnishing": listing.furnishing,
        "available_from": str(listing.available_from) if listing.available_from else None,
    }
    profile_payload = {
        "preferred_location": profile.preferred_location,
        "budget_min": profile.budget_min,
        "budget_max": profile.budget_max,
        "move_in_date": str(profile.move_in_date) if profile.move_in_date else None,
    }

    prompt = COMPATIBILITY_PROMPT.format(
        listing=json.dumps(listing_payload),
        profile=json.dumps(profile_payload),
    )

    try:
        genai.configure(api_key=settings.gemini_api_key)
        model = genai.GenerativeModel("gemini-1.5-flash")
        response = model.generate_content(prompt)
        parsed = _parse_llm_json(response.text or "")
        if not parsed:
            return None
        score = float(parsed.get("score", 0))
        explanation = str(parsed.get("explanation", "")).strip()
        if not explanation:
            return None
        return max(0.0, min(100.0, score)), explanation
    except Exception as exc:
        logger.warning("LLM scoring failed, using fallback: %s", exc)
        return None


def compute_compatibility(profile: TenantProfile, listing: Listing) -> tuple[float, str, str]:
    llm_result = llm_score(profile, listing)
    if llm_result:
        score, explanation = llm_result
        return score, explanation, "llm"

    score, explanation = rule_based_score(profile, listing)
    return score, explanation, "rule_based"
