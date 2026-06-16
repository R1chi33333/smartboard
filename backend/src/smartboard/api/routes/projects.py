from __future__ import annotations

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select

from ...models.db import Project, Task
from ...schemas.project import ProjectCreate, ProjectOut, ProjectUpdate
from ..deps import DB, CurrentUser

router = APIRouter(prefix="/projects", tags=["projects"])


async def _get_project_or_404(project_id: str, user_id: str, db: DB) -> Project:
    result = await db.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == user_id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("", response_model=list[ProjectOut])
async def list_projects(current_user: CurrentUser, db: DB) -> list[ProjectOut]:
    result = await db.execute(
        select(Project).where(Project.owner_id == current_user.id).order_by(Project.created_at.desc())
    )
    projects = result.scalars().all()

    out = []
    for p in projects:
        count_result = await db.execute(
            select(func.count()).where(Task.project_id == p.id)
        )
        count = count_result.scalar() or 0
        out.append(ProjectOut(
            id=p.id, name=p.name, description=p.description,
            owner_id=p.owner_id, created_at=p.created_at,
            updated_at=p.updated_at, task_count=count,
        ))
    return out


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
async def create_project(body: ProjectCreate, current_user: CurrentUser, db: DB) -> ProjectOut:
    project = Project(name=body.name, description=body.description, owner_id=current_user.id)
    db.add(project)
    await db.flush()
    await db.refresh(project)
    return ProjectOut(
        id=project.id, name=project.name, description=project.description,
        owner_id=project.owner_id, created_at=project.created_at,
        updated_at=project.updated_at, task_count=0,
    )


@router.get("/{project_id}", response_model=ProjectOut)
async def get_project(project_id: str, current_user: CurrentUser, db: DB) -> ProjectOut:
    project = await _get_project_or_404(project_id, current_user.id, db)
    count_result = await db.execute(select(func.count()).where(Task.project_id == project_id))
    count = count_result.scalar() or 0
    return ProjectOut(
        id=project.id, name=project.name, description=project.description,
        owner_id=project.owner_id, created_at=project.created_at,
        updated_at=project.updated_at, task_count=count,
    )


@router.patch("/{project_id}", response_model=ProjectOut)
async def update_project(
    project_id: str, body: ProjectUpdate, current_user: CurrentUser, db: DB
) -> ProjectOut:
    project = await _get_project_or_404(project_id, current_user.id, db)
    if body.name is not None:
        project.name = body.name
    if body.description is not None:
        project.description = body.description
    await db.flush()
    await db.refresh(project)
    count_result = await db.execute(select(func.count()).where(Task.project_id == project_id))
    count = count_result.scalar() or 0
    return ProjectOut(
        id=project.id, name=project.name, description=project.description,
        owner_id=project.owner_id, created_at=project.created_at,
        updated_at=project.updated_at, task_count=count,
    )


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(project_id: str, current_user: CurrentUser, db: DB) -> None:
    project = await _get_project_or_404(project_id, current_user.id, db)
    await db.delete(project)
