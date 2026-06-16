from __future__ import annotations

import json
import logging
from collections import defaultdict

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from ...core.security import decode_token

router = APIRouter()
logger = logging.getLogger(__name__)

# project_id -> set of connected WebSockets
_connections: dict[str, set[WebSocket]] = defaultdict(set)


async def broadcast(project_id: str, event: dict) -> None:
    dead: set[WebSocket] = set()
    for ws in _connections[project_id]:
        try:
            await ws.send_text(json.dumps(event))
        except Exception:
            dead.add(ws)
    _connections[project_id] -= dead


@router.websocket("/ws/projects/{project_id}")
async def project_ws(websocket: WebSocket, project_id: str) -> None:
    token = websocket.query_params.get("token")
    if not token or not decode_token(token):
        await websocket.close(code=4001)
        return

    await websocket.accept()
    _connections[project_id].add(websocket)
    logger.info("WS connected: project=%s total=%d", project_id, len(_connections[project_id]))

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
                if msg.get("type") == "ping":
                    await websocket.send_text(json.dumps({"type": "pong"}))
                elif msg.get("type") == "board_update":
                    await broadcast(project_id, msg)
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        _connections[project_id].discard(websocket)
        logger.info("WS disconnected: project=%s", project_id)
