import { useState } from "react";

interface Props {
  projectId: string;
  projectName: string;
}

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1";

export default function AIPanel({ projectId, projectName }: Props) {
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);

  const generateSummary = async () => {
    setLoading(true);
    setSummary("");
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(
        `${API_BASE}/projects/${projectId}/tasks/ai/summarize`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ project_name: projectName }),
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
            setSummary((prev) => prev + parsed.token);
          } catch {}
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        width: open ? 320 : 48,
        transition: "width 0.2s ease",
        borderLeft: "1px solid #30363d",
        background: "#161b22",
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        overflow: "hidden",
      }}
    >
      {/* Toggle button */}
      <button
        onClick={() => setOpen((v) => !v)}
        style={{
          background: "none",
          border: "none",
          color: "#58a6ff",
          cursor: "pointer",
          padding: "14px 12px",
          textAlign: "left",
          whiteSpace: "nowrap",
          fontSize: 13,
          fontWeight: 600,
          display: "flex",
          alignItems: "center",
          gap: 8,
          borderBottom: "1px solid #30363d",
        }}
        title="AI Assistant"
      >
        <span>✨</span>
        {open && <span>AI Assistant</span>}
      </button>

      {open && (
        <div style={{ padding: 16, flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
          <p style={{ margin: 0, fontSize: 12, color: "#7d8590" }}>
            Generate an AI summary of the current project status based on all tasks.
          </p>
          <button
            className="btn btn-primary"
            onClick={generateSummary}
            disabled={loading}
            style={{ justifyContent: "center", fontSize: 12 }}
          >
            {loading ? "Analyzing…" : "Summarize Project"}
          </button>
          {summary && (
            <div
              style={{
                background: "#0d1117",
                border: "1px solid #30363d",
                borderRadius: 8,
                padding: 12,
                fontSize: 12,
                lineHeight: 1.6,
                color: "#e6edf3",
                whiteSpace: "pre-wrap",
              }}
            >
              {summary}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
