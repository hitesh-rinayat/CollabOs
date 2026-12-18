from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session
from app.core.deps import get_current_user, require_role
from app.core.errors import fail
from app.core.security import rate_limit
from app.db.session import get_db
from app.models.entities import CreatorNote, User
from app.schemas import (
    AIAssistantRequest,
    AIAssistantResponse,
    AICampaignBriefRequest,
    AICampaignBriefResponse,
    AICreatorStudioRequest,
    AICreatorStudioResponse,
    AIInsightsResponse,
    AIMatchCreatorsRequest,
    AIMatchCreatorsResponse,
    AIStatusResponse,
    AIVideoAnalyzeRequest,
    AIVideoAnalyzeResponse,
    CreatorNoteCreateRequest,
    CreatorNoteListResponse,
    CreatorNoteOut,
    OkResponse,
    STANDARD_ERROR_RESPONSES,
)
from app.services.ai import (
    analyze_video_or_script,
    generate_campaign_brief,
    generate_creator_studio_content,
    generate_insights,
    get_ai_status,
    match_creators_from_query,
    run_business_assistant,
)

router = APIRouter(prefix="/ai", tags=["ai"])


@router.get(
    "/status",
    response_model=AIStatusResponse,
    summary="Check whether AI runs in Live or Demo Mode",
)
def ai_status():
    return get_ai_status()


@router.post(
    "/campaign-brief",
    response_model=AICampaignBriefResponse,
    summary="Generate structured campaign brief suggestions (Brand only)",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 422: STANDARD_ERROR_RESPONSES[422]},
)
def ai_campaign_brief(
    payload: AICampaignBriefRequest,
    request: Request,
    user: User = Depends(require_role("brand")),
):
    rate_limit(request, "ai_brief", 30)
    return generate_campaign_brief(payload.model_dump())


@router.post(
    "/match-creators",
    response_model=AIMatchCreatorsResponse,
    summary="Natural-language creator matching over real database profiles (Brand only)",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 422: STANDARD_ERROR_RESPONSES[422]},
)
def ai_match_creators(
    payload: AIMatchCreatorsRequest,
    request: Request,
    user: User = Depends(require_role("brand")),
    db: Session = Depends(get_db),
):
    rate_limit(request, "ai_match", 30)
    return match_creators_from_query(db, payload.query, payload.campaign_id)


@router.post(
    "/creator-studio",
    response_model=AICreatorStudioResponse,
    summary="Generate hooks, captions, hashtags, scripts, CTAs, ideas, or pitches in English/Hindi/Hinglish (Creator only)",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 422: STANDARD_ERROR_RESPONSES[422]},
)
def ai_creator_studio(
    payload: AICreatorStudioRequest,
    request: Request,
    user: User = Depends(require_role("creator")),
):
    rate_limit(request, "ai_studio", 40)
    return generate_creator_studio_content(payload.model_dump())


@router.get(
    "/creator-notes",
    response_model=CreatorNoteListResponse,
    summary="List saved AI Creator Studio notes",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403]},
)
def list_creator_notes(user: User = Depends(require_role("creator")), db: Session = Depends(get_db)):
    rows = db.query(CreatorNote).filter_by(creator_id=user.id).order_by(CreatorNote.created_at.desc()).all()
    return {
        "items": [
            {"id": r.id, "tool": r.tool, "title": r.title, "content": r.content, "created_at": r.created_at.isoformat()}
            for r in rows
        ]
    }


@router.post(
    "/creator-notes",
    response_model=CreatorNoteOut,
    summary="Save an AI Creator Studio output to notes",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 422: STANDARD_ERROR_RESPONSES[422]},
)
def save_creator_note(
    payload: CreatorNoteCreateRequest,
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    note = CreatorNote(creator_id=user.id, tool=payload.tool, title=payload.title, content=payload.content)
    db.add(note)
    db.commit()
    db.refresh(note)
    return {"id": note.id, "title": note.title, "tool": note.tool, "content": note.content, "created_at": note.created_at.isoformat()}


@router.delete(
    "/creator-notes/{note_id}",
    response_model=OkResponse,
    summary="Delete a saved AI Creator Studio note",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 404: STANDARD_ERROR_RESPONSES[404]},
)
def delete_creator_note(
    note_id: int,
    user: User = Depends(require_role("creator")),
    db: Session = Depends(get_db),
):
    note = db.get(CreatorNote, note_id)
    if not note or note.creator_id != user.id:
        fail(404, "Note not found")
    db.delete(note)
    db.commit()
    return {"ok": True}


@router.post(
    "/insights",
    response_model=AIInsightsResponse,
    summary="Generate factual insights computed from recorded DB figures",
    responses={401: STANDARD_ERROR_RESPONSES[401]},
)
def ai_insights(
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rate_limit(request, "ai_insights", 30)
    return generate_insights(db, user)


@router.post(
    "/assistant",
    response_model=AIAssistantResponse,
    summary="Role-scoped read-only AI Business Assistant",
    responses={401: STANDARD_ERROR_RESPONSES[401], 422: STANDARD_ERROR_RESPONSES[422]},
)
def ai_assistant(
    payload: AIAssistantRequest,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rate_limit(request, "ai_assistant", 40)
    return run_business_assistant(db, user, payload.message)


@router.post(
    "/video-analyze",
    response_model=AIVideoAnalyzeResponse,
    summary="Analyze creator script/metadata or video (Creator only)",
    responses={401: STANDARD_ERROR_RESPONSES[401], 403: STANDARD_ERROR_RESPONSES[403], 422: STANDARD_ERROR_RESPONSES[422]},
)
def ai_video_analyze(
    payload: AIVideoAnalyzeRequest,
    request: Request,
    user: User = Depends(require_role("creator")),
):
    rate_limit(request, "ai_video", 20)
    return analyze_video_or_script(payload.model_dump())
