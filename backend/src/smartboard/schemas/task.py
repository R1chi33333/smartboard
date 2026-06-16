from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

TaskStatus = Literal["todo", "in_progress", "in_review", "done"]
TaskPriority = Literal["low", "medium", "high", "urgent"]


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=300)
    description: str | None = None
    status: TaskStatus = "todo"
    priority: TaskPriority = "medium"
    assignee_id: str | None = None


class TaskUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=300)
    description: str | None = None
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    position: int | None = None
    assignee_id: str | None = None


class TaskMoveRequest(BaseModel):
    status: TaskStatus
    position: int


class TaskOut(BaseModel):
    id: str
    title: str
    description: str | None
    status: str
    priority: str
    position: int
    project_id: str
    assignee_id: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AIGenerateRequest(BaseModel):
    project_name: str
    task_title: str


class AISummaryRequest(BaseModel):
    project_name: str
    tasks: list[TaskOut]
