from datetime import datetime, timedelta, timezone
import json
from typing import List, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.cache import cache_service
from app.core.security import get_current_user
from app.db.database import SessionLocal, get_db
from app.db.models import Conversation, Message, User
from app.schemas.chat import (
    ConversationCreate,
    ConversationOut,
    ConversationRename,
    FeedbackUpdate,
    MessageOut,
    StreamMessageIn,
)
from app.services.llm_stream import stream_assistant_response

router = APIRouter(prefix="/api/conversations", tags=["conversations"])


def _get_owned_conversation(
    db: Session, conversation_id: str, user_id: str
) -> Conversation:
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == user_id)
        .first()
    )
    if not conv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found"
        )
    return conv


@router.get("", response_model=List[ConversationOut])
async def list_conversations(
    q: str = Query("", description="Search keyword in conversation title or messages"),
    sort: Literal["newest", "oldest", "title"] = Query("newest"),
    date_filter: Literal["all", "today", "7d", "30d"] = Query("all"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[ConversationOut]:
    epoch = await cache_service.get_user_epoch(current_user.id)
    cache_key = f"conv_list:{current_user.id}:{epoch}:{q}:{sort}:{date_filter}"
    cached = await cache_service.get(cache_key)
    if cached is not None:
        return [ConversationOut(**item) for item in cached]

    query = db.query(Conversation).filter(Conversation.user_id == current_user.id)

    now = datetime.now(timezone.utc)
    if date_filter == "today":
        query = query.filter(Conversation.updated_at >= now - timedelta(days=1))
    elif date_filter == "7d":
        query = query.filter(Conversation.updated_at >= now - timedelta(days=7))
    elif date_filter == "30d":
        query = query.filter(Conversation.updated_at >= now - timedelta(days=30))

    if q.strip():
        pattern = f"%{q.strip()}%"
        matching_msg_conv_ids = (
            db.query(Message.conversation_id)
            .filter(Message.content.ilike(pattern))
            .distinct()
        )
        query = query.filter(
            Conversation.title.ilike(pattern)
            | Conversation.id.in_(matching_msg_conv_ids)
        )

    if sort == "oldest":
        query = query.order_by(Conversation.updated_at.asc())
    elif sort == "title":
        query = query.order_by(Conversation.title.asc())
    else:
        query = query.order_by(Conversation.updated_at.desc())

    rows = query.all()
    result = [ConversationOut.model_validate(r) for r in rows]
    await cache_service.set(cache_key, [r.model_dump(mode="json") for r in result])
    return result


@router.post("", response_model=ConversationOut, status_code=status.HTTP_201_CREATED)
async def create_conversation(
    payload: ConversationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ConversationOut:
    conv = Conversation(
        user_id=current_user.id,
        title=(payload.title or "New Chat").strip()[:200],
    )
    db.add(conv)
    db.commit()
    db.refresh(conv)
    await cache_service.invalidate_user_conversations(current_user.id)
    return ConversationOut.model_validate(conv)


@router.patch("/{conversation_id}", response_model=ConversationOut)
async def rename_conversation(
    conversation_id: str,
    payload: ConversationRename,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ConversationOut:
    conv = _get_owned_conversation(db, conversation_id, current_user.id)
    conv.title = payload.title.strip()[:200]
    db.add(conv)
    db.commit()
    db.refresh(conv)
    await cache_service.invalidate_user_conversations(current_user.id, conversation_id)
    return ConversationOut.model_validate(conv)


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_conversation(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    conv = _get_owned_conversation(db, conversation_id, current_user.id)
    db.delete(conv)
    db.commit()
    await cache_service.invalidate_user_conversations(current_user.id, conversation_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/{conversation_id}/messages", response_model=List[MessageOut])
async def list_messages(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[MessageOut]:
    _get_owned_conversation(db, conversation_id, current_user.id)
    cache_key = f"conv_msgs:{current_user.id}:{conversation_id}"
    cached = await cache_service.get(cache_key)
    if cached is not None:
        return [MessageOut(**item) for item in cached]

    rows = (
        db.query(Message)
        .filter(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.asc())
        .all()
    )
    result = [MessageOut.from_orm_row(r) for r in rows]
    await cache_service.set(cache_key, [r.model_dump(mode="json") for r in result])
    return result


@router.post("/{conversation_id}/messages/stream")
async def stream_message(
    conversation_id: str,
    payload: StreamMessageIn,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    conv = _get_owned_conversation(db, conversation_id, current_user.id)

    if payload.regenerate:
        last_msg = (
            db.query(Message)
            .filter(Message.conversation_id == conversation_id)
            .order_by(Message.created_at.desc())
            .first()
        )
        if last_msg and last_msg.role == "assistant":
            db.delete(last_msg)
            db.commit()
    else:
        user_msg = Message(
            conversation_id=conversation_id,
            role="user",
            content=payload.content.strip(),
        )
        db.add(user_msg)
        if conv.title == "New Chat":
            conv.title = payload.content.strip()[:50]
        conv.updated_at = datetime.now(timezone.utc)
        db.add(conv)
        db.commit()

    prior_rows = (
        db.query(Message)
        .filter(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.asc())
        .all()
    )
    history = [{"role": m.role, "content": m.content} for m in prior_rows[:-1]]

    user_id = current_user.id
    model_pref = current_user.model_preference
    tone_pref = current_user.tone_preference
    prompt_text = payload.content.strip()

    async def event_generator():
        accumulated: List[str] = []
        choices_out: Optional[List[str]] = None
        try:
            async for event in stream_assistant_response(
                history=history,
                prompt=prompt_text,
                model=model_pref,
                tone=tone_pref,
            ):
                if await request.is_disconnected():
                    break
                if event["type"] == "token":
                    chunk = str(event["content"])
                    accumulated.append(chunk)
                    yield f"data: {json.dumps(event)}\n\n"
                elif event["type"] == "choices":
                    choices_out = list(event["choices"])  # type: ignore[arg-type]
                    yield f"data: {json.dumps(event)}\n\n"
        except Exception as exc:
            yield f"data: {json.dumps({'type': 'error', 'detail': str(exc)})}\n\n"
        finally:
            full_content = "".join(accumulated)
            if full_content.strip():
                save_db = SessionLocal()
                try:
                    assistant_msg = Message(
                        conversation_id=conversation_id,
                        role="assistant",
                        content=full_content,
                        choices_json=json.dumps(choices_out) if choices_out else None,
                    )
                    save_db.add(assistant_msg)
                    target_conv = (
                        save_db.query(Conversation)
                        .filter(Conversation.id == conversation_id)
                        .first()
                    )
                    if target_conv:
                        target_conv.updated_at = datetime.now(timezone.utc)
                        save_db.add(target_conv)
                    save_db.commit()
                    save_db.refresh(assistant_msg)
                    msg_out = MessageOut.from_orm_row(assistant_msg).model_dump(mode="json")
                    yield f"data: {json.dumps({'type': 'done', 'message': msg_out})}\n\n"
                finally:
                    save_db.close()
            await cache_service.invalidate_user_conversations(user_id, conversation_id)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.patch("/{conversation_id}/messages/{message_id}/feedback", response_model=MessageOut)
async def update_message_feedback(
    conversation_id: str,
    message_id: str,
    payload: FeedbackUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageOut:
    _get_owned_conversation(db, conversation_id, current_user.id)
    msg = (
        db.query(Message)
        .filter(Message.id == message_id, Message.conversation_id == conversation_id)
        .first()
    )
    if not msg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")
    msg.feedback = payload.feedback
    db.add(msg)
    db.commit()
    db.refresh(msg)
    await cache_service.invalidate_user_conversations(current_user.id, conversation_id)
    return MessageOut.from_orm_row(msg)


@router.get("/{conversation_id}/export")
def export_conversation(
    conversation_id: str,
    format: Literal["md", "json"] = Query("md"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    conv = _get_owned_conversation(db, conversation_id, current_user.id)
    messages = (
        db.query(Message)
        .filter(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.asc())
        .all()
    )

    safe_slug = "".join(c if c.isalnum() or c in "-_" else "_" for c in conv.title).strip("_") or "chat"

    if format == "json":
        payload = {
            "id": conv.id,
            "title": conv.title,
            "created_at": conv.created_at.isoformat(),
            "updated_at": conv.updated_at.isoformat(),
            "messages": [MessageOut.from_orm_row(m).model_dump(mode="json") for m in messages],
        }
        return Response(
            content=json.dumps(payload, indent=2),
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{safe_slug}.json"'},
        )

    lines = [
        f"# {conv.title}",
        f"*Exported: {datetime.now(timezone.utc).isoformat()}*",
        "",
    ]
    for m in messages:
        speaker = "User" if m.role == "user" else "Assistant"
        lines.append(f"## {speaker} ({m.created_at.strftime('%Y-%m-%d %H:%M UTC')})")
        lines.append("")
        lines.append(m.content)
        lines.append("")

    return Response(
        content="\n".join(lines),
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{safe_slug}.md"'},
    )
