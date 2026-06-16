import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { projectsApi } from "../api/projects";
import type { User } from "../types";

interface Props {
  user: User;
  onLogout: () => void;
  onOpenProject: (id: string) => void;
}

export default function DashboardPage({ user, onLogout, onOpenProject }: Props) {
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => projectsApi.list().then((r) => r.data),
  });

  const createMut = useMutation({
    mutationFn: () => projectsApi.create(newName, newDesc || undefined),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      setCreating(false);
      setNewName("");
      setNewDesc("");
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => projectsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects"] }),
  });

  return (
    <div style={{ minHeight: "100vh", background: "#0d1117" }}>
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
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 20 }}>⚡</span>
          <span style={{ color: "#58a6ff", fontWeight: 700 }}>SmartBoard</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ color: "#7d8590", fontSize: 13 }}>
            👤 {user.name}
          </span>
          <button className="btn btn-ghost" onClick={onLogout} style={{ padding: "4px 12px" }}>
            Sign Out
          </button>
        </div>
      </nav>

      <div style={{ maxWidth: 960, margin: "0 auto", padding: "32px 24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>My Projects</h1>
            <p style={{ color: "#7d8590", fontSize: 13, marginTop: 4 }}>
              {projects.length} project{projects.length !== 1 ? "s" : ""}
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            + New Project
          </button>
        </div>

        {/* Create form */}
        {creating && (
          <div className="card" style={{ marginBottom: 24 }}>
            <h3 style={{ margin: "0 0 16px", fontSize: 15 }}>New Project</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label className="label">Project Name *</label>
                <input
                  className="input"
                  placeholder="e.g. E-commerce Platform"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  autoFocus
                />
              </div>
              <div>
                <label className="label">Description (optional)</label>
                <input
                  className="input"
                  placeholder="Brief description…"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  className="btn btn-primary"
                  onClick={() => newName.trim() && createMut.mutate()}
                  disabled={!newName.trim() || createMut.isPending}
                >
                  {createMut.isPending ? "Creating…" : "Create"}
                </button>
                <button className="btn btn-ghost" onClick={() => setCreating(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {isLoading ? (
          <p style={{ color: "#7d8590" }}>Loading…</p>
        ) : projects.length === 0 ? (
          <div style={{ textAlign: "center", padding: "64px 0", color: "#7d8590" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📋</div>
            <p style={{ marginBottom: 16 }}>No projects yet. Create your first one!</p>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: 16,
            }}
          >
            {projects.map((p) => (
              <div
                key={p.id}
                className="card"
                style={{ cursor: "pointer", transition: "border-color 0.15s" }}
                onClick={() => onOpenProject(p.id)}
                onMouseEnter={(e) =>
                  ((e.currentTarget as HTMLDivElement).style.borderColor = "#58a6ff")
                }
                onMouseLeave={(e) =>
                  ((e.currentTarget as HTMLDivElement).style.borderColor = "#30363d")
                }
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{p.name}</h3>
                  <button
                    className="btn btn-ghost"
                    style={{ padding: "2px 8px", fontSize: 12 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`Delete "${p.name}"?`)) deleteMut.mutate(p.id);
                    }}
                  >
                    🗑
                  </button>
                </div>
                {p.description && (
                  <p style={{ color: "#7d8590", fontSize: 13, margin: "0 0 12px" }}>
                    {p.description}
                  </p>
                )}
                <div style={{ display: "flex", gap: 8 }}>
                  <span
                    style={{
                      background: "#1f6feb33",
                      color: "#58a6ff",
                      padding: "2px 8px",
                      borderRadius: 20,
                      fontSize: 12,
                    }}
                  >
                    {p.task_count} task{p.task_count !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
