import { useState, useRef, useEffect } from "react";
import type { Task, TaskStatus, TaskPriority } from "../../types";

interface Props {
  task?: Task | null;
  defaultStatus?: TaskStatus;
  projectId: string;
  projectName: string;
  onSave: (data: {
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
  }) => void;
  onClose: () => void;
}

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1";

export default function TaskModal({
  task,
  defaultStatus = "todo",
  projectId,
  projectName,
  onSave,
  onClose,
}: Props) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? "medium");
  const [aiLoading, setAiLoading] = useState(false);
  const descRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const generateDescription = async () => {
    if (!title.trim()) return;
    setAiLoading(true);
    setDescription("");
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(
        `${API_BASE}/projects/${projectId}/tasks/ai/generate-description`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ project_name: projectName, task_title: title }),
        }
      );
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") break;
          try {
            const parsed = JSON.parse(data) as { token: string };
            setDescription((prev) => prev + parsed.token);
          } catch {}
        }
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({ title: title.trim(), description: description.trim(), status, priority });
  };

  return (
    <div
      style={{
        position: "fixed", inset: 0, background: "#00000099",
        display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000,
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="card"
        style={{ width: 520, maxHeight: "85vh", overflowY: "auto", padding: 24 }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 16 }}>{task ? "Edit Task" : "New Task"}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#7d8590", cursor: "pointer", fontSize: 18 }}>×</button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label className="label">Title *</label>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Task title…"
              autoFocus
            />
          </div>

          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
              <label className="label" style={{ margin: 0 }}>Description</label>
              <button
                className="btn btn-ghost"
                style={{ padding: "2px 10px", fontSize: 11 }}
                onClick={generateDescription}
                disabled={!title.trim() || aiLoading}
              >
                {aiLoading ? "✨ Generating…" : "✨ AI Generate"}
              </button>
            </div>
            <textarea
              ref={descRef}
              className="input"
              style={{ resize: "vertical", minHeight: 100, fontFamily: "inherit" }}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Task description…"
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label className="label">Status</label>
              <select
                className="input"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="in_review">In Review</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select
                className="input"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={!title.trim()}
              style={{ flex: 1, justifyContent: "center" }}
            >
              {task ? "Save Changes" : "Create Task"}
            </button>
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}
