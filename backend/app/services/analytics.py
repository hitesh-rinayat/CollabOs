from collections import defaultdict
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.entities import Campaign, CampaignMetric, Collaboration, PaymentRecord, User
from app.services.payments import compute_payment_summary


def _parse_dt(val: str | None) -> datetime | None:
    if not val:
        return None
    try:
        dt = datetime.fromisoformat(val.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except ValueError:
        return None


def _in_range(dt: datetime | None, start: datetime | None, end: datetime | None) -> bool:
    if not dt:
        return True
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    if start and dt < start:
        return False
    if end and dt > end:
        return False
    return True


def get_brand_analytics(
    db: Session,
    brand_id: int,
    start_date: str | None = None,
    end_date: str | None = None,
    campaign_id: int | None = None,
) -> dict:
    start_dt = _parse_dt(start_date)
    end_dt = _parse_dt(end_date)

    camp_query = db.query(Campaign).filter_by(brand_id=brand_id)
    if campaign_id:
        camp_query = camp_query.filter(Campaign.id == campaign_id)
    campaigns = camp_query.all()
    camp_map = {c.id: c for c in campaigns}

    collab_query = db.query(Collaboration).filter_by(brand_id=brand_id)
    if campaign_id:
        collab_query = collab_query.filter(Collaboration.campaign_id == campaign_id)
    collabs = collab_query.all()
    collab_ids = [c.id for c in collabs]

    payments = (
        db.query(PaymentRecord).filter(PaymentRecord.collaboration_id.in_(collab_ids)).all()
        if collab_ids
        else []
    )
    paid_payments = [p for p in payments if p.paid_on is not None and _in_range(p.paid_on, start_dt, end_dt)]
    total_spend = sum(p.amount for p in paid_payments)

    metrics = (
        db.query(CampaignMetric)
        .filter(CampaignMetric.collaboration_id.in_(collab_ids))
        .order_by(CampaignMetric.recorded_on.asc())
        .all()
        if collab_ids
        else []
    )
    filtered_metrics = [m for m in metrics if _in_range(m.recorded_on, start_dt, end_dt)]

    total_views = sum(m.views for m in filtered_metrics)
    total_reach = sum(m.reach for m in filtered_metrics)
    total_likes = sum(m.likes for m in filtered_metrics)
    total_comments = sum(m.comments for m in filtered_metrics)
    total_shares = sum(m.shares for m in filtered_metrics)
    total_saves = sum(m.saves for m in filtered_metrics)
    total_engagement = total_likes + total_comments + total_shares + total_saves
    avg_engagement_rate = round((total_engagement / total_views) * 100, 2) if total_views > 0 else 0.0
    cost_per_engagement = round(total_spend / total_engagement, 2) if total_engagement > 0 else None

    # Time series by date
    ts_map: dict[str, dict] = defaultdict(lambda: {"date": "", "views": 0, "engagement": 0, "reach": 0})
    for m in filtered_metrics:
        key = m.recorded_on.strftime("%Y-%m-%d")
        ts_map[key]["date"] = key
        ts_map[key]["views"] += m.views
        ts_map[key]["reach"] += m.reach
        ts_map[key]["engagement"] += m.likes + m.comments + m.shares + m.saves
    time_series = [ts_map[k] for k in sorted(ts_map.keys())]

    # Campaign-wise breakdown
    collab_by_camp: dict[int, list[Collaboration]] = defaultdict(list)
    for col in collabs:
        collab_by_camp[col.campaign_id].append(col)

    metrics_by_collab: dict[int, list[CampaignMetric]] = defaultdict(list)
    for m in filtered_metrics:
        metrics_by_collab[m.collaboration_id].append(m)

    paid_by_collab: dict[int, int] = defaultdict(int)
    for p in paid_payments:
        paid_by_collab[p.collaboration_id] += p.amount

    campaign_rows = []
    for c in campaigns:
        c_collabs = collab_by_camp.get(c.id, [])
        c_metrics = [m for col in c_collabs for m in metrics_by_collab.get(col.id, [])]
        c_views = sum(m.views for m in c_metrics)
        c_eng = sum(m.likes + m.comments + m.shares + m.saves for m in c_metrics)
        c_spend = sum(paid_by_collab.get(col.id, 0) for col in c_collabs)
        campaign_rows.append(
            {
                "campaign_id": c.id,
                "title": c.title,
                "status": c.status,
                "collaborations": len(c_collabs),
                "views": c_views,
                "engagement": c_eng,
                "engagement_rate": round((c_eng / c_views) * 100, 2) if c_views > 0 else 0.0,
                "spend": c_spend,
                "has_data": len(c_metrics) > 0,
                "is_sample": c.is_sample,
            }
        )

    status_counts: dict[str, int] = defaultdict(int)
    for col in collabs:
        status_counts[col.status] += 1
    status_mix = [{"name": k.replace("_", " ").title(), "value": v} for k, v in status_counts.items()]

    comp_counts: dict[str, int] = defaultdict(int)
    for c in campaigns:
        comp_counts[c.compensation_type] += 1
    compensation_mix = [{"name": k.replace("_", " ").title(), "value": v} for k, v in comp_counts.items()]

    source_labels = sorted({m.source for m in filtered_metrics})
    has_sample = any(c.is_sample for c in campaigns) or any(m.is_sample for m in filtered_metrics)

    return {
        "summary": {
            "total_expenditure": total_spend,
            "creators_collaborated": len({col.creator_id for col in collabs}),
            "active_collaborations": sum(1 for col in collabs if col.status != "completed"),
            "completed_collaborations": sum(1 for col in collabs if col.status == "completed"),
            "total_views": total_views,
            "total_reach": total_reach,
            "total_engagement": total_engagement,
            "avg_engagement_rate": avg_engagement_rate,
            "cost_per_engagement": cost_per_engagement,
        },
        "time_series": time_series,
        "campaign_comparison": campaign_rows,
        "status_mix": status_mix,
        "compensation_mix": compensation_mix,
        "source_labels": source_labels,
        "has_sample": has_sample,
        "disclaimer": "Social platform APIs are not connected. All metrics are manually reported.",
        "engagement_formula": "(likes + comments + shares + saves) ÷ views × 100",
    }


def get_creator_analytics(
    db: Session,
    creator_id: int,
    start_date: str | None = None,
    end_date: str | None = None,
    campaign_id: int | None = None,
) -> dict:
    start_dt = _parse_dt(start_date)
    end_dt = _parse_dt(end_date)

    collab_query = db.query(Collaboration).filter_by(creator_id=creator_id)
    if campaign_id:
        collab_query = collab_query.filter(Collaboration.campaign_id == campaign_id)
    collabs = collab_query.all()
    collab_ids = [c.id for c in collabs]

    payments = (
        db.query(PaymentRecord).filter(PaymentRecord.collaboration_id.in_(collab_ids)).all()
        if collab_ids
        else []
    )
    paid_payments = [p for p in payments if p.paid_on is not None and _in_range(p.paid_on, start_dt, end_dt)]
    total_earnings = sum(p.amount for p in paid_payments)

    pending_payments = 0
    for col in collabs:
        summary = compute_payment_summary(db, col)
        pending_payments += summary["outstanding_balance"]

    metrics = (
        db.query(CampaignMetric)
        .filter(CampaignMetric.collaboration_id.in_(collab_ids))
        .order_by(CampaignMetric.recorded_on.asc())
        .all()
        if collab_ids
        else []
    )
    filtered_metrics = [m for m in metrics if _in_range(m.recorded_on, start_dt, end_dt)]

    total_views = sum(m.views for m in filtered_metrics)
    total_reach = sum(m.reach for m in filtered_metrics)
    total_likes = sum(m.likes for m in filtered_metrics)
    total_comments = sum(m.comments for m in filtered_metrics)
    total_shares = sum(m.shares for m in filtered_metrics)
    total_saves = sum(m.saves for m in filtered_metrics)
    total_engagement = total_likes + total_comments + total_shares + total_saves
    avg_engagement_rate = round((total_engagement / total_views) * 100, 2) if total_views > 0 else 0.0

    ts_map: dict[str, dict] = defaultdict(lambda: {"date": "", "views": 0, "engagement": 0, "reach": 0})
    for m in filtered_metrics:
        key = m.recorded_on.strftime("%Y-%m-%d")
        ts_map[key]["date"] = key
        ts_map[key]["views"] += m.views
        ts_map[key]["reach"] += m.reach
        ts_map[key]["engagement"] += m.likes + m.comments + m.shares + m.saves
    time_series = [ts_map[k] for k in sorted(ts_map.keys())]

    campaign_comparison = []
    for col in collabs:
        camp = db.get(Campaign, col.campaign_id)
        brand = db.get(User, col.brand_id)
        c_metrics = [m for m in filtered_metrics if m.collaboration_id == col.id]
        v = sum(m.views for m in c_metrics)
        e = sum(m.likes + m.comments + m.shares + m.saves for m in c_metrics)
        earned = sum(p.amount for p in paid_payments if p.collaboration_id == col.id)
        campaign_comparison.append(
            {
                "collaboration_id": col.id,
                "campaign_id": col.campaign_id,
                "title": camp.title if camp else f"Collaboration #{col.id}",
                "brand_name": brand.brand_profile.business_name if brand and brand.brand_profile else "Brand",
                "status": col.status,
                "views": v,
                "engagement": e,
                "engagement_rate": round((e / v) * 100, 2) if v > 0 else 0.0,
                "earned": earned,
                "has_data": len(c_metrics) > 0,
                "is_sample": col.is_sample,
            }
        )

    status_counts: dict[str, int] = defaultdict(int)
    for col in collabs:
        status_counts[col.status] += 1
    status_mix = [{"name": k.replace("_", " ").title(), "value": v} for k, v in status_counts.items()]

    source_labels = sorted({m.source for m in filtered_metrics})
    has_sample = any(col.is_sample for col in collabs) or any(m.is_sample for m in filtered_metrics)

    return {
        "summary": {
            "total_collaborations": len(collabs),
            "completed_collaborations": sum(1 for col in collabs if col.status == "completed"),
            "total_earnings": total_earnings,
            "pending_payments": pending_payments,
            "total_views": total_views,
            "total_reach": total_reach,
            "total_likes": total_likes,
            "total_comments": total_comments,
            "total_shares": total_shares,
            "total_saves": total_saves,
            "total_engagement": total_engagement,
            "avg_engagement_rate": avg_engagement_rate,
        },
        "time_series": time_series,
        "campaign_comparison": campaign_comparison,
        "status_mix": status_mix,
        "source_labels": source_labels,
        "has_sample": has_sample,
        "disclaimer": "Social platform APIs are not connected. All metrics are manually reported.",
        "engagement_formula": "(likes + comments + shares + saves) ÷ views × 100",
    }
