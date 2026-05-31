from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.analysis_job import AnalysisJob
from app.models.repository import Repository
from app.models.user import User
from app.models.workspace import Workspace
from app.schemas.repository import (
    RepositoryCreate,
    RepositoryListResponse,
    RepositoryOut,
)
from app.services.audit import create_audit_event
from app.services.github_url import parse_public_github_url

router = APIRouter()


def get_or_create_default_workspace(db: Session, user: User) -> Workspace:
    workspace = db.scalar(
        select(Workspace).where(Workspace.owner_user_id == user.id).limit(1)
    )

    if workspace:
        return workspace

    workspace = Workspace(name="Default Workspace", owner_user_id=user.id)
    db.add(workspace)
    db.flush()
    return workspace


@router.get("", response_model=RepositoryListResponse)
def list_repositories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> RepositoryListResponse:
    workspace = get_or_create_default_workspace(db, current_user)

    repositories = list(
        db.scalars(
            select(Repository)
            .where(Repository.workspace_id == workspace.id)
            .order_by(desc(Repository.created_at))
        )
    )

    return RepositoryListResponse(repositories=repositories)


@router.post("", response_model=RepositoryOut, status_code=status.HTTP_201_CREATED)
def create_repository(
    payload: RepositoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Repository:
    workspace = get_or_create_default_workspace(db, current_user)

    try:
        parsed = parse_public_github_url(payload.url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    existing = db.scalar(
        select(Repository).where(
            Repository.workspace_id == workspace.id,
            Repository.url == parsed.canonical_url,
        )
    )

    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Repository already exists in this workspace.",
        )

    repository = Repository(
        workspace_id=workspace.id,
        provider="github",
        url=parsed.canonical_url,
        owner=parsed.owner,
        name=parsed.name,
        status="created",
        language_summary={},
    )
    db.add(repository)
    db.flush()

    job = AnalysisJob(
        repository_id=repository.id,
        job_type="repo_ingestion",
        status="queued",
        progress=0,
        message="Phase 1 placeholder. Safe cloning and file ingestion arrive in Phase 2.",
    )
    db.add(job)

    create_audit_event(
        db,
        workspace_id=workspace.id,
        actor_user_id=current_user.id,
        event_type="repository_created",
        entity_type="repository",
        entity_id=str(repository.id),
        metadata={
            "url": repository.url,
            "owner": repository.owner,
            "name": repository.name,
        },
    )

    db.commit()
    db.refresh(repository)

    return repository
