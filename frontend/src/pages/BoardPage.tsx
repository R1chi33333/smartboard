import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { projectsApi, tasksApi } from "../api/projects";
import type { Task, TaskStatus, User } from "../types";
import KanbanBoard from "../components/board/KanbanBoard";
import TaskModal from "../components/board/TaskModal";
import AIPanel from "../components/board/AIPanel";

interface Props {
  projectId: string;
  user: User;
  onBack: () => void;
  onLogout: () => void;
}

const WS_BASE = import.meta.env.VITE_WS_URL ?? "ws://localhost:8000";

export default function BoardPage({ projectId, user, onBack, onLogout }: Props) {
  const qc = useQueryClient();
  const [modalState, setModalState] = useState<{
    open: boolean;
    task: Task | null;
    defaultStatus: TaskStatus;
  }>({ open: false, task: null, defaultStatus: "todo" });

  const wsRef = useRef<WebSocket | null>(null);

  const { data: project, isLoading: projLoading } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => projectsApi.get(projectId).then((r) => r.data),
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ["tasks", projectId],
    queryFn: () => tasksApi.list(projectId).then((r) => r.data),
  });

  // WebSocket for real-time updates
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    const ws = new WebSocket(`${WS_BASE}/ws/projects/${projectId}?token=${token}`);
    wsRef.current = ws;
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data as string) as { type: string };
        if (msg.type === "board_update") {
          qc.invalidateQueries({ queryKey: ["tasks", projectId] });
          qc.invalidateQueries({ queryKey: ["projects"] });
        }
      } catch {}
    };
    return () => ws.close();
  }, [projectId, qc]);

  const createMut = useMutation({
    mutationFn: (data: {
      title: string;
      description: string;
      status: TaskStatus;
      priority: Task["priority"];
    }) => tasksApi.create(projectId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks", projectId] });
      qc.invalidateQueries({ queryKey: ["project", projectId] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      setModalState({ open: false, task: null, defaultStatus: "todo" });
    },
  });

  const updateMut = useMutation({
    mutationFn: ({ taskId, data }: { taskId: string; data: { title?: string; description?: string; status?: TaskStatus; priority?: Task["priority"]; position?: number } }) =>
      tasksApi.update(projectId, taskId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks", projectId] });
      setModalState({ open: false, task: null, defaultStatus: "todo" });
    },
  });

  const moveMut = useMutation({
    mutationFn: ({
      taskId,
      status,
      position,
    }: {
      taskId: string;
      status: TaskStatus;
      position: number;
    }) => tasksApi.move(projectId, taskId, status, position),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks", projectId] }),
  });

  const deleteMut = useMutation({
    mutationFn: (taskId: string) => tasksApi.delete(projectId, taskId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks", projectId] });
      qc.invalidateQueries({ queryKey: ["project", projectId] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  const handleSave = (data: {
    title: string;
    description: string;
    status: TaskStatus;
    priority: Task["priority"];
  }) => {
    if (modalState.task) {
      updateMut.mutate({ taskId: modalState.task.id, data });
    } else {
      createMut.mutate(data);
    }
  };

  const handleMove = (taskId: string, status: TaskStatus, position: number) => {
    moveMut.mutate({ taskId, status, position });
  };

  const handleDelete = (taskId: string) => {
    if (confirm("Delete this task?")) deleteMut.mutate(taskId);
  };

  if (projLoading || tasksLoading) {
    return (
      <div style={{ minHeight: "100vh", background: "#0d1117", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "#7d8590" }}>Loading board…</p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#0d1117", display: "flex", flexDirection: "column" }}>
      {/* Navbar */}
      <nav
        style={{
          background: "#161b22",
          borderBottom: "1px solid #30363d",
          padding: "0 24px",
          height: 56,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            onClick={onBack}
            style={{ background: "none", border: "none", color: "#7d8590", cursor: "pointer", fontSize: 13 }}
          >
            ← Projects
          </button>
          <span style={{ color: "#30363d" }}>/</span>
          <span style={{ color: "#e6edf3", fontWeight: 600, fontSize: 14 }}>
            {project?.name ?? "Board"}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button
            className="btn btn-primary"
            onClick={() => setModalState({ open: true, task: null, defaultStatus: "todo" })}
            style={{ padding: "5px 14px", fontSize: 13 }}
          >
            + Add Task
          </button>
          <span style={{ color: "#7d8590", fontSize: 13 }}>👤 {user.name}</span>
          <button className="btn btn-ghost" onClick={onLogout} style={{ padding: "4px 12px" }}>
            Sign Out
          </button>
        </div>
      </nav>

      {/* Project description */}
      {project?.description && (
        <div style={{ background: "#0d1117", borderBottom: "1px solid #30363d", padding: "8px 24px" }}>
          <p style={{ margin: 0, color: "#7d8590", fontSize: 12 }}>{project.description}</p>
        </div>
      )}

      {/* Board + AI Panel */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        <div style={{ flex: 1, padding: "24px", overflowX: "auto" }}>
          <KanbanBoard
            tasks={tasks}
            onMove={handleMove}
            onEdit={(task) => setModalState({ open: true, task, defaultStatus: task.status })}
            onDelete={handleDelete}
            onAddTask={(status) => setModalState({ open: true, task: null, defaultStatus: status })}
          />
        </div>
        <AIPanel projectId={projectId} projectName={project?.name ?? ""} />
      </div>

      {/* Task Modal */}
      {modalState.open && (
        <TaskModal
          task={modalState.task}
          defaultStatus={modalState.defaultStatus}
          projectId={projectId}
          projectName={project?.name ?? ""}
          onSave={handleSave}
          onClose={() => setModalState({ open: false, task: null, defaultStatus: "todo" })}
        />
      )}
    </div>
  );
}
