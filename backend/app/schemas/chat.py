from datetime import datetime
import json
from typing import Any, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class ConversationCreate(BaseModel):
    title: Optional[str] = Field("New Chat", min_length=1, max_length=200)


class ConversationRename(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)


class ConversationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    title: str
    created_at: datetime
    updated_at: datetime


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    conversation_id: str
    role: Literal["user", "assistant"]
    content: str
    choices: Optional[List[str]] = None
    feedback: Optional[Literal["up", "down"]] = None
    created_at: datetime

    @classmethod
    def from_orm_row(cls, row: Any) -> "MessageOut":
        choices = None
        if getattr(row, "choices_json", None):
            try:
                choices = json.loads(row.choices_json)
            except Exception:
                choices = None
        return cls(
            id=row.id,
            conversation_id=row.conversation_id,
            role=row.role,
            content=row.content,
            choices=choices,
            feedback=row.feedback,
            created_at=row.created_at,
        )


class StreamMessageIn(BaseModel):
    content: str = Field(..., min_length=1, max_length=16000)
    regenerate: bool = False

    @field_validator("content")
    @classmethod
    def not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Message content cannot be empty")
        return v


class FeedbackUpdate(BaseModel):
    feedback: Optional[Literal["up", "down"]] = None
