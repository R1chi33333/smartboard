from __future__ import annotations

import pytest
from httpx import AsyncClient


async def _setup(client: AsyncClient, suffix: str) -> tuple[str, str]:
    email = f"task_{suffix}@test.com"
    await client.post(
        "/api/v1/auth/register",
        json={"email": email, "name": f"User {suffix}", "password": "pass1234"},
    )
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "pass1234"},
    )
    token = res.json()["access_token"]
    proj = await client.post(
        "/api/v1/projects",
        json={"name": f"Board-{suffix}"},
        headers={"Authorization": f"Bearer {token}"},
    )
    return token, proj.json()["id"]


@pytest.mark.asyncio
async def test_create_task(client: AsyncClient) -> None:
    token, pid = await _setup(client, "create")
    hdrs = {"Authorization": f"Bearer {token}"}
    res = await client.post(
        f"/api/v1/projects/{pid}/tasks",
        json={"title": "First task", "priority": "high"},
        headers=hdrs,
    )
    assert res.status_code == 201
    data = res.json()
    assert data["title"] == "First task"
    assert data["priority"] == "high"
    assert data["status"] == "todo"


@pytest.mark.asyncio
async def test_list_tasks(client: AsyncClient) -> None:
    token, pid = await _setup(client, "list")
    hdrs = {"Authorization": f"Bearer {token}"}
    await client.post(f"/api/v1/projects/{pid}/tasks", json={"title": "T1"}, headers=hdrs)
    await client.post(f"/api/v1/projects/{pid}/tasks", json={"title": "T2"}, headers=hdrs)

    res = await client.get(f"/api/v1/projects/{pid}/tasks", headers=hdrs)
    assert res.status_code == 200
    titles = [t["title"] for t in res.json()]
    assert "T1" in titles
    assert "T2" in titles


@pytest.mark.asyncio
async def test_update_task(client: AsyncClient) -> None:
    token, pid = await _setup(client, "update")
    hdrs = {"Authorization": f"Bearer {token}"}
    created = await client.post(
        f"/api/v1/projects/{pid}/tasks",
        json={"title": "Original"},
        headers=hdrs,
    )
    tid = created.json()["id"]

    res = await client.patch(
        f"/api/v1/projects/{pid}/tasks/{tid}",
        json={"title": "Updated", "priority": "urgent"},
        headers=hdrs,
    )
    assert res.status_code == 200
    assert res.json()["title"] == "Updated"
    assert res.json()["priority"] == "urgent"


@pytest.mark.asyncio
async def test_move_task(client: AsyncClient) -> None:
    token, pid = await _setup(client, "move")
    hdrs = {"Authorization": f"Bearer {token}"}
    created = await client.post(
        f"/api/v1/projects/{pid}/tasks",
        json={"title": "Movable"},
        headers=hdrs,
    )
    tid = created.json()["id"]
    assert created.json()["status"] == "todo"

    res = await client.patch(
        f"/api/v1/projects/{pid}/tasks/{tid}/move",
        json={"status": "in_progress", "position": 0},
        headers=hdrs,
    )
    assert res.status_code == 200
    assert res.json()["status"] == "in_progress"


@pytest.mark.asyncio
async def test_delete_task(client: AsyncClient) -> None:
    token, pid = await _setup(client, "delete")
    hdrs = {"Authorization": f"Bearer {token}"}
    created = await client.post(
        f"/api/v1/projects/{pid}/tasks",
        json={"title": "To be deleted"},
        headers=hdrs,
    )
    tid = created.json()["id"]

    res = await client.delete(f"/api/v1/projects/{pid}/tasks/{tid}", headers=hdrs)
    assert res.status_code == 204

    tasks = await client.get(f"/api/v1/projects/{pid}/tasks", headers=hdrs)
    ids = [t["id"] for t in tasks.json()]
    assert tid not in ids


@pytest.mark.asyncio
async def test_task_position_ordering(client: AsyncClient) -> None:
    token, pid = await _setup(client, "order")
    hdrs = {"Authorization": f"Bearer {token}"}
    for title in ["A", "B", "C"]:
        await client.post(f"/api/v1/projects/{pid}/tasks", json={"title": title}, headers=hdrs)

    res = await client.get(f"/api/v1/projects/{pid}/tasks", headers=hdrs)
    tasks = res.json()
    todo_tasks = [t for t in tasks if t["status"] == "todo"]
    positions = [t["position"] for t in todo_tasks]
    assert positions == sorted(positions)
