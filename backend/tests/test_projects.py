from __future__ import annotations

import pytest
from httpx import AsyncClient


async def create_user_and_get_token(client: AsyncClient, suffix: str) -> str:
    email = f"proj_{suffix}@test.com"
    await client.post(
        "/api/v1/auth/register",
        json={"email": email, "name": f"User {suffix}", "password": "pass1234"},
    )
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "pass1234"},
    )
    return res.json()["access_token"]  # type: ignore[no-any-return]


@pytest.mark.asyncio
async def test_create_project(client: AsyncClient) -> None:
    token = await create_user_and_get_token(client, "create1")
    res = await client.post(
        "/api/v1/projects",
        json={"name": "Alpha", "description": "Alpha project"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 201
    data = res.json()
    assert data["name"] == "Alpha"
    assert data["task_count"] == 0


@pytest.mark.asyncio
async def test_list_projects(client: AsyncClient) -> None:
    token = await create_user_and_get_token(client, "list1")
    hdrs = {"Authorization": f"Bearer {token}"}
    await client.post("/api/v1/projects", json={"name": "P1"}, headers=hdrs)
    await client.post("/api/v1/projects", json={"name": "P2"}, headers=hdrs)

    res = await client.get("/api/v1/projects", headers=hdrs)
    assert res.status_code == 200
    names = [p["name"] for p in res.json()]
    assert "P1" in names
    assert "P2" in names


@pytest.mark.asyncio
async def test_get_project(client: AsyncClient) -> None:
    token = await create_user_and_get_token(client, "get1")
    hdrs = {"Authorization": f"Bearer {token}"}
    created = await client.post("/api/v1/projects", json={"name": "GetMe"}, headers=hdrs)
    pid = created.json()["id"]

    res = await client.get(f"/api/v1/projects/{pid}", headers=hdrs)
    assert res.status_code == 200
    assert res.json()["id"] == pid


@pytest.mark.asyncio
async def test_update_project(client: AsyncClient) -> None:
    token = await create_user_and_get_token(client, "upd1")
    hdrs = {"Authorization": f"Bearer {token}"}
    created = await client.post("/api/v1/projects", json={"name": "OldName"}, headers=hdrs)
    pid = created.json()["id"]

    res = await client.patch(f"/api/v1/projects/{pid}", json={"name": "NewName"}, headers=hdrs)
    assert res.status_code == 200
    assert res.json()["name"] == "NewName"


@pytest.mark.asyncio
async def test_delete_project(client: AsyncClient) -> None:
    token = await create_user_and_get_token(client, "del1")
    hdrs = {"Authorization": f"Bearer {token}"}
    created = await client.post("/api/v1/projects", json={"name": "DeleteMe"}, headers=hdrs)
    pid = created.json()["id"]

    res = await client.delete(f"/api/v1/projects/{pid}", headers=hdrs)
    assert res.status_code == 204

    res2 = await client.get(f"/api/v1/projects/{pid}", headers=hdrs)
    assert res2.status_code == 404


@pytest.mark.asyncio
async def test_project_isolation(client: AsyncClient) -> None:
    token_a = await create_user_and_get_token(client, "isola")
    token_b = await create_user_and_get_token(client, "isolb")

    created = await client.post(
        "/api/v1/projects",
        json={"name": "Private"},
        headers={"Authorization": f"Bearer {token_a}"},
    )
    pid = created.json()["id"]

    res = await client.get(f"/api/v1/projects/{pid}", headers={"Authorization": f"Bearer {token_b}"})
    assert res.status_code == 404
