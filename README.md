# SmartBoard — AI-Powered Project Management Platform

A full-stack project management tool with a Kanban board, real-time collaboration via WebSocket, and AI-powered task assistance through a local Ollama LLM.

![SmartBoard Demo](assets/demo.gif)

## Features

- **Kanban Board** — drag-and-drop tasks across To Do / In Progress / In Review / Done columns
- **AI Task Description** — generate task descriptions on demand via streaming SSE
- **AI Project Summary** — get an instant AI analysis of project progress
- **Real-Time Sync** — all connected clients see board changes instantly via WebSocket
- **JWT Auth** — secure register / login flow with per-user project isolation
- **Dark Theme UI** — GitHub-inspired dark interface built with React + TypeScript + Tailwind CSS

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS v3, @hello-pangea/dnd, @tanstack/react-query |
| Backend | Python 3.13, FastAPI, SQLAlchemy 2.0 (async), Alembic |
| Database | PostgreSQL 16 |
| Auth | JWT (python-jose), bcrypt |
| AI | Ollama (streaming SSE), qwen2.5-coder:32b |
| Real-Time | WebSocket (Starlette) |
| Infra | Docker, docker-compose, GitHub Actions CI |

## Quick Start

### Prerequisites
- Docker + docker-compose
- [Ollama](https://ollama.ai) running locally with `qwen2.5-coder:32b` pulled

```bash
ollama pull qwen2.5-coder:32b
```

### Run with Docker

```bash
git clone https://github.com/R1chi33333/smartboard
cd smartboard
docker compose up --build
```

Open `http://localhost` — register an account and start creating projects.

### Local Development

**Backend**

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
# start postgres first (docker compose up postgres)
uvicorn smartboard.main:app --reload
```

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

API docs available at `http://localhost:8000/docs`.

## Running Tests

```bash
cd backend
source .venv/bin/activate
pytest tests/ -v
```

19 tests covering auth, project CRUD, task CRUD, task move, and access isolation.

## Project Structure

```
smartboard/
├── backend/
│   ├── src/smartboard/
│   │   ├── api/routes/     # auth, projects, tasks, websocket
│   │   ├── core/           # config, database, security
│   │   ├── models/         # SQLAlchemy ORM models
│   │   └── schemas/        # Pydantic v2 schemas
│   ├── alembic/            # database migrations
│   └── tests/              # pytest test suite
├── frontend/
│   └── src/
│       ├── api/            # axios client + typed API calls
│       ├── components/     # KanbanBoard, TaskCard, TaskModal, AIPanel
│       ├── hooks/          # useAuth
│       └── pages/          # LoginPage, DashboardPage, BoardPage
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/auth/register` | Create account |
| POST | `/api/v1/auth/login` | Login → JWT |
| GET | `/api/v1/auth/me` | Current user |
| GET/POST | `/api/v1/projects` | List / create projects |
| GET/PATCH/DELETE | `/api/v1/projects/{id}` | Project detail |
| GET/POST | `/api/v1/projects/{id}/tasks` | List / create tasks |
| PATCH | `/api/v1/projects/{id}/tasks/{tid}` | Update task |
| PATCH | `/api/v1/projects/{id}/tasks/{tid}/move` | Move task (Kanban) |
| DELETE | `/api/v1/projects/{id}/tasks/{tid}` | Delete task |
| POST | `/api/v1/projects/{id}/tasks/ai/generate-description` | AI task description (SSE) |
| POST | `/api/v1/projects/{id}/tasks/ai/summarize` | AI project summary (SSE) |
| WS | `/ws/projects/{id}?token=...` | Real-time board updates |

## License

MIT
