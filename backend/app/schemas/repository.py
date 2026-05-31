import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class RepositoryCreate(BaseModel):
    url: str = Field(
        min_length=10,
        max_length=500,
        examples=["https://github.com/vercel/next.js"],
    )


class RepositoryOut(BaseModel):
    id: uuid.UUID
    url: str
    provider: str
    owner: str
    name: str
    default_branch: str | None
    status: str
    file_count: int
    total_bytes: int
    language_summary: dict[str, Any]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class RepositoryListResponse(BaseModel):
    repositories: list[RepositoryOut]
