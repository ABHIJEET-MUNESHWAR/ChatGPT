from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    display_name: str = Field(..., min_length=1, max_length=100)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: str
    display_name: str
    theme_preference: str
    model_preference: str
    tone_preference: str
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class SettingsUpdate(BaseModel):
    display_name: Optional[str] = Field(None, min_length=1, max_length=100)
    theme_preference: Optional[Literal["light", "dark"]] = None
    model_preference: Optional[str] = Field(None, min_length=1, max_length=50)
    tone_preference: Optional[Literal["balanced", "concise", "creative", "technical"]] = None
