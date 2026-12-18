from dataclasses import dataclass
from sqlalchemy.orm import Session
from app.core.constants import RELATED_NICHES
from app.models.entities import Campaign, CampaignMetric, Collaboration, CreatorProfile


@dataclass
class MatchFactor:
    key: str
    label: str
    weight: int
    raw_score: float | None  # 0.0 to 1.0, or None if excluded
    status: str  # met | partial | missed | excluded
    detail: str


def compute_match(
    creator: CreatorProfile,
    campaign: Campaign,
    past_avg_engagement: float | None = None,
) -> dict:
    reasons: list[str] = []
    missing_requirements: list[str] = []
    concerns: list[str] = ["Creator stats are self-reported"]
    factors: list[MatchFactor] = []

    # 1. Niche compatibility (25)
    c_niche = (creator.niche or "").strip()
    c_secondary = {s.strip() for s in (creator.secondary_niches or []) if s}
    target_niche = (campaign.preferred_niche or "").strip()
    if not target_niche:
        factors.append(MatchFactor("niche", "Niche compatibility", 25, None, "excluded", "Campaign has no preferred niche set"))
        missing_requirements.append("Missing information: campaign preferred niche")
    elif c_niche.lower() == target_niche.lower() or target_niche.lower() in {s.lower() for s in c_secondary}:
        factors.append(MatchFactor("niche", "Niche compatibility", 25, 1.0, "met", f"Matches {target_niche} niche"))
        reasons.append(f"Niche matches {target_niche}")
    elif target_niche in RELATED_NICHES.get(c_niche, set()) or c_niche in RELATED_NICHES.get(target_niche, set()):
        factors.append(MatchFactor("niche", "Niche compatibility", 25, 0.6, "partial", f"{c_niche} is adjacent to {target_niche}"))
        reasons.append(f"Related niche: {c_niche} ↔ {target_niche}")
    else:
        factors.append(MatchFactor("niche", "Niche compatibility", 25, 0.0, "missed", f"Creator niche ({c_niche}) differs from {target_niche}"))
        missing_requirements.append(f"Niche mismatch: {c_niche} vs {target_niche}")

    # 2. Location (20)
    camp_city = (campaign.city or "").strip().lower()
    camp_state = (campaign.state or "").strip().lower()
    cr_city = (creator.city or "").strip().lower()
    cr_state = (creator.state or "").strip().lower()
    if camp_city in ("remote", "remote / any", "any", ""):
        factors.append(MatchFactor("location", "Location", 20, 1.0, "met", "Campaign allows Remote / Any location"))
        reasons.append("Location open to Remote / Any")
    elif cr_city == camp_city:
        factors.append(MatchFactor("location", "Location", 20, 1.0, "met", f"Same city: {creator.city}"))
        reasons.append(f"Based in {creator.city}")
    elif camp_state and cr_state == camp_state:
        factors.append(MatchFactor("location", "Location", 20, 0.6, "partial", f"Same state ({creator.state}), different city ({creator.city})"))
        reasons.append(f"Same state ({creator.state})")
    else:
        factors.append(MatchFactor("location", "Location", 20, 0.2, "missed", f"Located in {creator.city or 'unknown'}, campaign prefers {campaign.city}"))
        missing_requirements.append(f"Outside preferred city: {creator.city or 'Unknown'} vs {campaign.city}")

    # 3. Platform (10)
    req_plat = (campaign.platform or "both").lower()
    has_ig = bool((creator.instagram_url or "").strip())
    has_yt = bool((creator.youtube_url or "").strip())
    if req_plat == "instagram":
        ok = has_ig
    elif req_plat == "youtube":
        ok = has_yt
    else:
        ok = has_ig or has_yt
    if ok:
        factors.append(MatchFactor("platform", "Platform", 10, 1.0, "met", f"Active on required platform ({req_plat})"))
        reasons.append(f"Active on {req_plat}")
    else:
        factors.append(MatchFactor("platform", "Platform", 10, 0.0, "missed", f"Missing profile URL for {req_plat}"))
        missing_requirements.append(f"No {req_plat} profile linked")

    # 4. Follower range (10)
    min_f = campaign.min_followers or 0
    max_f = campaign.max_followers
    followers = creator.followers or 0
    if followers <= 0 and min_f > 0:
        factors.append(MatchFactor("followers", "Follower range", 10, 0.0, "missed", f"0 followers vs {min_f:,} minimum"))
        missing_requirements.append(f"Below minimum followers: 0 vs {min_f:,}")
    elif followers >= min_f and (max_f is None or max_f <= 0 or followers <= max_f):
        factors.append(MatchFactor("followers", "Follower range", 10, 1.0, "met", f"{followers:,} followers within target range"))
        reasons.append(f"{followers:,} followers fits target range")
    elif followers < min_f and min_f > 0:
        ratio = max(0.0, min(1.0, followers / min_f))
        factors.append(MatchFactor("followers", "Follower range", 10, ratio, "partial" if ratio >= 0.5 else "missed", f"Below minimum followers: {followers:,} vs {min_f:,}"))
        missing_requirements.append(f"Below minimum followers: {followers:,} vs {min_f:,}")
    else:
        # Above max_followers -> mild falloff
        ratio = max(0.3, min(1.0, max_f / followers)) if max_f and followers > 0 else 1.0
        factors.append(MatchFactor("followers", "Follower range", 10, ratio, "partial", f"Above target max ({followers:,} vs {max_f:,})"))

    # 5. Engagement rate (10)
    min_eng = campaign.min_engagement_rate or 0.0
    cr_eng = creator.engagement_rate or 0.0
    if min_eng <= 0:
        factors.append(MatchFactor("engagement", "Engagement rate", 10, 1.0, "met", f"No minimum required ({cr_eng:.1f}% reported)"))
    elif cr_eng >= min_eng:
        factors.append(MatchFactor("engagement", "Engagement rate", 10, 1.0, "met", f"{cr_eng:.1f}% meets {min_eng:.1f}% minimum"))
        reasons.append(f"{cr_eng:.1f}% engagement meets {min_eng:.1f}% min")
    else:
        ratio = max(0.0, min(1.0, cr_eng / min_eng))
        factors.append(MatchFactor("engagement", "Engagement rate", 10, ratio, "partial" if ratio >= 0.6 else "missed", f"{cr_eng:.1f}% vs {min_eng:.1f}% minimum"))
        missing_requirements.append(f"Engagement below minimum: {cr_eng:.1f}% vs {min_eng:.1f}%")

    # 6. Budget compatibility (15)
    c_budget = creator.starting_budget
    camp_max = campaign.budget_max or campaign.budget_min or 0
    if c_budget is None or c_budget <= 0 or camp_max <= 0:
        factors.append(MatchFactor("budget", "Budget compatibility", 15, None, "excluded", "Missing starting budget or monetary cap (excluded & re-normalised)"))
        missing_requirements.append("Missing information: budget comparison unavailable")
    elif c_budget <= camp_max:
        factors.append(MatchFactor("budget", "Budget compatibility", 15, 1.0, "met", f"Starting rate ₹{c_budget:,} fits ₹{camp_max:,} budget"))
        reasons.append(f"Budget fits (₹{c_budget:,} ≤ ₹{camp_max:,})")
    else:
        over_ratio = camp_max / c_budget
        scaled = max(0.0, min(1.0, over_ratio))
        factors.append(MatchFactor("budget", "Budget compatibility", 15, scaled, "partial" if scaled >= 0.6 else "missed", f"Starting rate ₹{c_budget:,} exceeds ₹{camp_max:,}"))
        missing_requirements.append(f"Starting rate ₹{c_budget:,} exceeds budget ₹{camp_max:,}")

    # 7. Language (5)
    camp_lang = (campaign.language or "").strip().lower()
    cr_langs = {l.strip().lower() for l in (creator.languages or []) if l}
    if not camp_lang:
        factors.append(MatchFactor("language", "Language", 5, None, "excluded", "No campaign language specified"))
    elif camp_lang in cr_langs or (camp_lang == "hinglish" and ("hindi" in cr_langs or "english" in cr_langs)):
        factors.append(MatchFactor("language", "Language", 5, 1.0, "met", f"Creates in {campaign.language}"))
        reasons.append(f"Speaks {campaign.language}")
    else:
        factors.append(MatchFactor("language", "Language", 5, 0.0, "missed", f"Campaign prefers {campaign.language}"))
        missing_requirements.append(f"Language not listed: {campaign.language}")

    # 8. Previous performance (5)
    if past_avg_engagement is None:
        factors.append(MatchFactor("performance", "Previous performance", 5, None, "excluded", "No past collaboration metrics recorded (excluded & re-normalised)"))
        concerns.append("No past collaboration data")
    else:
        perf_score = min(1.0, max(0.2, past_avg_engagement / 5.0))
        factors.append(MatchFactor("performance", "Previous performance", 5, perf_score, "met" if perf_score >= 0.7 else "partial", f"Recorded past engagement: {past_avg_engagement:.1f}%"))
        reasons.append(f"Verified CollabOS history ({past_avg_engagement:.1f}% avg engagement)")

    active_weight = sum(f.weight for f in factors if f.raw_score is not None)
    if active_weight == 0:
        final_score = 0
    else:
        weighted_sum = sum(f.weight * f.raw_score for f in factors if f.raw_score is not None)
        final_score = round((weighted_sum / active_weight) * 100)

    breakdown = []
    for f in factors:
        norm_weight = round((f.weight / active_weight) * 100, 1) if (active_weight > 0 and f.raw_score is not None) else 0.0
        contribution = round((f.weight * f.raw_score / active_weight) * 100, 1) if (active_weight > 0 and f.raw_score is not None) else 0.0
        breakdown.append(
            {
                "key": f.key,
                "label": f.label,
                "base_weight": f.weight,
                "normalized_weight": norm_weight,
                "contribution": contribution,
                "status": f.status,
                "detail": f.detail,
            }
        )

    return {
        "score": int(max(0, min(100, final_score))),
        "reasons": reasons,
        "missing_requirements": missing_requirements,
        "concerns": concerns,
        "breakdown": breakdown,
    }


def get_creator_past_avg_engagement(db: Session, creator_user_id: int) -> float | None:
    collabs = db.query(Collaboration.id).filter_by(creator_id=creator_user_id).all()
    if not collabs:
        return None
    collab_ids = [c[0] for c in collabs]
    metrics = db.query(CampaignMetric).filter(CampaignMetric.collaboration_id.in_(collab_ids)).all()
    if not metrics:
        return None
    rates = []
    for m in metrics:
        if m.views > 0:
            eng = (m.likes + m.comments + m.shares + m.saves) / m.views * 100.0
            rates.append(eng)
    if not rates:
        return None
    return sum(rates) / len(rates)
