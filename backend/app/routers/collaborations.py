from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.deps import get_current_user, require_role
from app.core.errors import fail
from app.db.session import get_db
from app.models.entities import (
    ActivityLog,
    BrandProfile,
    Campaign,
    Collaboration,
    CreatorProfile,
    Deliverable,
    Message,
    ReferenceMaterial,
    User,
)
from app.schemas import (
    ActivityListResponse,
    CollaborationListResponse,
    CollaborationOut,
    CollaborationTransitionResponse,
    DeliverableCreateUpdate,
    DeliverableListResponse,
    DeliverableOut,
    MessageCreateRequest,
    MessageListResponse,
    MessageOut,
    PublishRecordRequest,
    ReferenceCreateRequest,
    ReferenceListResponse,
    ReferenceOut,
    STANDARD_ERROR_RESPONSES,
    TransitionRequest,
)
from app.services.notifications import create_notification
from app.services.payments import compute_payment_summary
from app.services.workflow import log_activity, transition_collaboration
from app.utils.serializers import (
    serialize_brand_profile,
    serialize_campaign,
    serialize_collaboration,
    serialize_creator_profile,
)

router = APIRouter(tags=["collaborations"])


def get_participant_collab(db: Session, collab_id: int, user: User) -> Collaboration:
    collab = db.get(Collaboration, collab_id)
    if not collab:
        fail(404, "Collaboration not found")
    if user.id not in (collab.brand_id, collab.creator_id):
        fail(403, "You are not a participant in this collaboration")
    return collab


def serialize_collab_full(db: Session, col: Collaboration) -> dict:
    data = serialize_collaboration(col)
    camp = db.get(Campaign, col.campaign_id)
    bp = db.query(BrandProfile).filter_by(user_id=col.brand_id).first()
    cp = db.query(CreatorProfile).filter_by(user_id=col.creator_id).first()
    data["campaign"] = serialize_campaign(camp, bp) if camp else None
    data["brand"] = serialize_brand_profile(bp, include_contact=False) if bp else None
    data["creator"] = serialize_creator_profile(cp, include_private=False) if cp else None
    data["payment_summary"] = compute_payment_summary(db, col)
    return data


@router.get(
    "/collaborations",
    response_model=CollaborationListResponse,
    summary="List collaborations for the authenticated brand or creator",
    responses={401: STANDARD_ERROR_RESPONSES[401]},
)
def list_collaborations(
    status: str = "",
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Collaboration)
    if user.role == "brand":
        q = q.filter_by(brand_id=user.id)
    else:
        q = q.filter_by(creator_id=user.id)
    if status:
        q = q.filter_by(status=status)
    rows = q.order_by(Collaboration.updated_at.desc()).all()
    return {"items": [serialize_collab_full(db, r) for r in rows], "total": len(rows)}


@router.get(
    "/collaborations/{collab_id}",
    response_model=CollaborationOut,
    summary="Get full collaboration workspace summary",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def get_collaboration(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = get_participant_collab(db, collab_id, user)
    return serialize_collab_full(db, col)


@router.post(
    "/collaborations/{collab_id}/transition",
    response_model=CollaborationTransitionResponse,
    summary="Transition collaboration lifecycle status via backend state machine",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
        422: STANDARD_ERROR_RESPONSES[422],
    },
)
def transition_collab_endpoint(
    collab_id: int,
    payload: TransitionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = get_participant_collab(db, collab_id, user)
    result = transition_collaboration(
        db,
        col,
        user,
        payload.to_status,
        note=payload.note,
        publication_url=payload.publication_url,
        force_complete_note=payload.completion_note,
    )
    db.commit()
    db.refresh(col)
    return {"collaboration": serialize_collab_full(db, col), "warnings": result["warnings"]}


@router.get(
    "/collaborations/{collab_id}/activity",
    response_model=ActivityListResponse,
    summary="Get audit and activity log for a collaboration",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def get_collab_activity(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_participant_collab(db, collab_id, user)
    rows = (
        db.query(ActivityLog)
        .filter_by(entity_type="collaboration", entity_id=collab_id)
        .order_by(ActivityLog.timestamp.desc(), ActivityLog.id.desc())
        .all()
    )
    actor_ids = {r.actor_id for r in rows}
    users = {u.id: u for u in db.query(User).filter(User.id.in_(actor_ids)).all()} if actor_ids else {}
    return {
        "items": [
            {
                "id": r.id,
                "actor_id": r.actor_id,
                "actor_name": users[r.actor_id].full_name if r.actor_id in users else "User",
                "actor_role": users[r.actor_id].role if r.actor_id in users else "",
                "action": r.action,
                "from_status": r.from_status,
                "to_status": r.to_status,
                "metadata": r.metadata_json,
                "timestamp": r.timestamp.isoformat() if r.timestamp else None,
            }
            for r in rows
        ]
    }


@router.get(
    "/collaborations/{collab_id}/deliverables",
    response_model=DeliverableListResponse,
    summary="List deliverables for a collaboration",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def list_deliverables(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_participant_collab(db, collab_id, user)
    rows = db.query(Deliverable).filter_by(collaboration_id=collab_id).order_by(Deliverable.id.asc()).all()
    return {
        "items": [
            {
                "id": d.id,
                "collaboration_id": d.collaboration_id,
                "type": d.type,
                "description": d.description,
                "quantity": d.quantity,
                "due_date": d.due_date.isoformat() if d.due_date else None,
                "status": d.status,
            }
            for d in rows
        ]
    }


@router.post(
    "/collaborations/{collab_id}/deliverables",
    response_model=DeliverableOut,
    summary="Add a deliverable to a collaboration (Brand only)",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def add_deliverable(
    collab_id: int,
    payload: DeliverableCreateUpdate,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    col = get_participant_collab(db, collab_id, user)
    d = Deliverable(
        collaboration_id=col.id,
        type=payload.type,
        description=payload.description,
        quantity=payload.quantity,
        due_date=payload.due_date,
        status=payload.status,
    )
    db.add(d)
    log_activity(db, user.id, "collaboration", col.id, "deliverable_added", None, None, {"type": payload.type})
    db.commit()
    db.refresh(d)
    return {
        "id": d.id,
        "collaboration_id": d.collaboration_id,
        "type": d.type,
        "description": d.description,
        "quantity": d.quantity,
        "due_date": d.due_date.isoformat() if d.due_date else None,
        "status": d.status,
    }


@router.put(
    "/collaborations/{collab_id}/deliverables/{deliverable_id}",
    response_model=DeliverableOut,
    summary="Update deliverable status or details",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def update_deliverable(
    collab_id: int,
    deliverable_id: int,
    payload: DeliverableCreateUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_participant_collab(db, collab_id, user)
    d = db.get(Deliverable, deliverable_id)
    if not d or d.collaboration_id != collab_id:
        fail(404, "Deliverable not found")
    if user.role == "brand":
        d.type = payload.type
        d.description = payload.description
        d.quantity = payload.quantity
        d.due_date = payload.due_date
    d.status = payload.status
    db.commit()
    return {
        "id": d.id,
        "collaboration_id": d.collaboration_id,
        "type": d.type,
        "description": d.description,
        "quantity": d.quantity,
        "due_date": d.due_date.isoformat() if d.due_date else None,
        "status": d.status,
    }


@router.get(
    "/collaborations/{collab_id}/references",
    response_model=ReferenceListResponse,
    summary="List brand reference materials for a collaboration",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def list_references(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_participant_collab(db, collab_id, user)
    rows = db.query(ReferenceMaterial).filter_by(collaboration_id=collab_id).order_by(ReferenceMaterial.created_at.desc()).all()
    return {
        "items": [
            {
                "id": r.id,
                "collaboration_id": r.collaboration_id,
                "title": r.title,
                "url": r.url,
                "notes": r.notes,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ]
    }


@router.post(
    "/collaborations/{collab_id}/references",
    response_model=ReferenceOut,
    summary="Add reference material link (Brand only)",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def add_reference(
    collab_id: int,
    payload: ReferenceCreateRequest,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    col = get_participant_collab(db, collab_id, user)
    r = ReferenceMaterial(
        collaboration_id=col.id,
        title=payload.title,
        url=payload.url,
        notes=payload.notes,
        added_by=user.id,
    )
    db.add(r)
    log_activity(db, user.id, "collaboration", col.id, "reference_added", None, None, {"title": payload.title})
    db.commit()
    db.refresh(r)
    return {
        "id": r.id,
        "collaboration_id": r.collaboration_id,
        "title": r.title,
        "url": r.url,
        "notes": r.notes,
        "created_at": r.created_at.isoformat() if r.created_at else None,
    }


@router.post(
    "/collaborations/{collab_id}/publish-record",
    response_model=CollaborationOut,
    summary="Record live publication URL after submission approval",
    responses={
        401: STANDARD_ERROR_RESPONSES[401],
        403: STANDARD_ERROR_RESPONSES[403],
        404: STANDARD_ERROR_RESPONSES[404],
        409: STANDARD_ERROR_RESPONSES[409],
        422: STANDARD_ERROR_RESPONSES[422],
    },
)
def record_publication(
    collab_id: int,
    payload: PublishRecordRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = get_participant_collab(db, collab_id, user)
    transition_collaboration(
        db,
        col,
        user,
        "published",
        note=payload.note or f"Published at {payload.publication_url}",
        publication_url=payload.publication_url,
    )
    db.commit()
    db.refresh(col)
    return serialize_collab_full(db, col)


@router.get(
    "/collaborations/{collab_id}/messages",
    response_model=MessageListResponse,
    summary="List messages in a collaboration thread",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def list_messages(
    collab_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_participant_collab(db, collab_id, user)
    rows = db.query(Message).filter_by(collaboration_id=collab_id).order_by(Message.created_at.asc(), Message.id.asc()).all()
    sender_ids = {r.sender_id for r in rows}
    users = {u.id: u for u in db.query(User).filter(User.id.in_(sender_ids)).all()} if sender_ids else {}
    return {
        "items": [
            {
                "id": m.id,
                "collaboration_id": m.collaboration_id,
                "sender_id": m.sender_id,
                "sender_name": users[m.sender_id].full_name if m.sender_id in users else "User",
                "sender_role": users[m.sender_id].role if m.sender_id in users else "",
                "body": m.body,
                "created_at": m.created_at.isoformat() if m.created_at else None,
            }
            for m in rows
        ]
    }


@router.post(
    "/collaborations/{collab_id}/messages",
    response_model=MessageOut,
    summary="Send a message in a collaboration thread",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def send_message(
    collab_id: int,
    payload: MessageCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = get_participant_collab(db, collab_id, user)
    m = Message(collaboration_id=col.id, sender_id=user.id, body=payload.body)
    db.add(m)
    other_id = col.creator_id if user.id == col.brand_id else col.brand_id
    other_role = "creator" if other_id == col.creator_id else "brand"
    create_notification(
        db,
        other_id,
        "message",
        f"New message from {user.full_name}",
        payload.body[:120],
        f"/{other_role}/collaborations/{col.id}?tab=messages",
    )
    db.commit()
    db.refresh(m)
    return {
        "id": m.id,
        "collaboration_id": m.collaboration_id,
        "sender_id": m.sender_id,
        "sender_name": user.full_name,
        "sender_role": user.role,
        "body": m.body,
        "created_at": m.created_at.isoformat() if m.created_at else None,
    }
