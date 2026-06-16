from __future__ import annotations

import json
import logging
from collections.abc import AsyncGenerator

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select

from ...core.config import get_settings
from ...models.db import Project, Task
from ...schemas.task import (
    AIGenerateRequest,
    AISummaryRequest,
    TaskCreate,
    TaskMoveRequest,
    TaskOut,
    TaskUpdate,
)
from ..deps import DB, CurrentUser

router = APIRouter(prefix="/projects/{project_id}/tasks", tags=["tasks"])
logger = logging.getLogger(__name__)


async def _verify_project(project_id: str, user_id: str, db: DB) -> Project:
    result = await db.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == user_id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("", response_model=list[TaskOut])
async def list_tasks(project_id: str, current_user: CurrentUser, db: DB) -> list[TaskOut]:
    await _verify_project(project_id, current_user.id, db)
    result = await db.execute(
        select(Task)
        .where(Task.project_id == project_id)
        .order_by(Task.status, Task.position)
    )
    return [TaskOut.model_validate(t) for t in result.scalars().all()]


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_task(
    project_id: str, body: TaskCreate, current_user: CurrentUser, db: DB
) -> TaskOut:
    await _verify_project(project_id, current_user.id, db)
    count_result = await db.execute(
        select(Task).where(Task.project_id == project_id, Task.status == body.status)
    )
    position = len(count_result.scalars().all())
    task = Task(
        title=body.title,
        description=body.description,
        status=body.status,
        priority=body.priority,
        position=position,
        project_id=project_id,
        assignee_id=body.assignee_id,
    )
    db.add(task)
    await db.flush()
    await db.refresh(task)
    return TaskOut.model_validate(task)


@router.patch("/{task_id}", response_model=TaskOut)
async def update_task(
    project_id: str, task_id: str, body: TaskUpdate, current_user: CurrentUser, db: DB
) -> TaskOut:
    await _verify_project(project_id, current_user.id, db)
    result = await db.execute(
        select(Task).where(Task.id == task_id, Task.project_id == project_id)
    )
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    for field, value in body.model_dump(exclude_none=True).items():
        setattr(task, field, value)
    await db.flush()
    await db.refresh(task)
    return TaskOut.model_validate(task)


@router.patch("/{task_id}/move", response_model=TaskOut)
async def move_task(
    project_id: str, task_id: str, body: TaskMoveRequest, current_user: CurrentUser, db: DB
) -> TaskOut:
    await _verify_project(project_id, current_user.id, db)
    result = await db.execute(
        select(Task).where(Task.id == task_id, Task.project_id == project_id)
    )
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    task.status = body.status
    task.position = body.position
    await db.flush()
    await db.refresh(task)
    return TaskOut.model_validate(task)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    project_id: str, task_id: str, current_user: CurrentUser, db: DB
) -> None:
    await _verify_project(project_id, current_user.id, db)
    result = await db.execute(
        select(Task).where(Task.id == task_id, Task.project_id == project_id)
    )
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    await db.delete(task)


# ── AI endpoints ─────────────────────────────────────────────────────────────

async def _ollama_stream(prompt: str) -> AsyncGenerator[str, None]:
    import httpx

    settings = get_settings()
    url = f"{settings.ollama_base_url}/api/generate"
    payload = {"model": settings.ollama_model, "prompt": prompt, "stream": True}

    async with httpx.AsyncClient(timeout=60.0) as client:
        async with client.stream("POST", url, json=payload) as resp:
            async for line in resp.aiter_lines():
                if not line:
                    continue
                try:
                    data = json.loads(line)
                    token = data.get("response", "")
                    if token:
                        yield f"data: {json.dumps({'token': token})}\n\n"
                    if data.get("done"):
                        yield "data: [DONE]\n\n"
                        return
                except json.JSONDecodeError:
                    continue


@router.post("/ai/generate-description")
async def ai_generate_description(
    project_id: str, body: AIGenerateRequest, current_user: CurrentUser
) -> StreamingResponse:
    prompt = (
        f"You are a helpful project management assistant.\n"
        f"Project: {body.project_name}\n"
        f"Task title: {body.task_title}\n\n"
        f"Write a clear, concise task description (2-4 sentences) for this task. "
        f"Include what needs to be done, acceptance criteria, and any key considerations. "
        f"Be specific and actionable. Do not add any preamble."
    )
    return StreamingResponse(_ollama_stream(prompt), media_type="text/event-stream")


@router.post("/ai/summarize")
async def ai_summarize_project(
    project_id: str, body: AISummaryRequest, current_user: CurrentUser
) -> StreamingResponse:
    todo = [t for t in body.tasks if t.status == "todo"]
    in_progress = [t for t in body.tasks if t.status == "in_progress"]
    done = [t for t in body.tasks if t.status == "done"]

    task_summary = (
        f"Todo ({len(todo)}): {', '.join(t.title for t in todo[:5])}\n"
        f"In Progress ({len(in_progress)}): {', '.join(t.title for t in in_progress[:5])}\n"
        f"Done ({len(done)}): {', '.join(t.title for t in done[:5])}\n"
    )

    prompt = (
        f"You are a project management AI assistant.\n"
        f"Project: {body.project_name}\n"
        f"Current task status:\n{task_summary}\n\n"
        f"Provide a brief project status summary (3-5 sentences): "
        f"overall progress, what's being worked on, blockers or risks, and recommended next steps. "
        f"Be concise and actionable."
    )
    return StreamingResponse(_ollama_stream(prompt), media_type="text/event-stream")
