from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import get_password_hash
from app.models.user import User
from app.models.workspace import Workspace
from app.services.audit import create_audit_event


def seed_demo_user(db: Session) -> None:
    existing_user = db.scalar(select(User).where(User.email == settings.DEMO_EMAIL))

    if existing_user:
        workspace = db.scalar(
            select(Workspace).where(Workspace.owner_user_id == existing_user.id)
        )
        if not workspace:
            workspace = Workspace(
                name="Demo Workspace",
                owner_user_id=existing_user.id,
            )
            db.add(workspace)
            db.flush()
        db.commit()
        return

    user = User(
        email=settings.DEMO_EMAIL,
        full_name=settings.DEMO_USER_NAME,
        hashed_password=get_password_hash(settings.DEMO_PASSWORD),
        is_active=True,
    )
    db.add(user)
    db.flush()

    workspace = Workspace(
        name="Demo Workspace",
        owner_user_id=user.id,
    )
    db.add(workspace)
    db.flush()

    create_audit_event(
        db,
        workspace_id=workspace.id,
        actor_user_id=user.id,
        event_type="demo_user_seeded",
        entity_type="user",
        entity_id=str(user.id),
        metadata={"email": user.email},
    )

    db.commit()
