import type { Task } from "../../types";

const PRIORITY_COLORS: Record<string, string> = {
  low: "#7d8590",
  medium: "#ffa657",
  high: "#f85149",
  urgent: "#f85149",
};

const PRIORITY_LABELS: Record<string, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "🔥 Urgent",
};

interface Props {
  task: Task;
  onEdit: () => void;
  onDelete: () => void;
}

export default function TaskCard({ task, onEdit, onDelete }: Props) {
  return (
    <div
      className="card"
      style={{
        padding: "10px 12px",
        cursor: "grab",
        userSelect: "none",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <p
          style={{ margin: 0, fontSize: 13, fontWeight: 500, lineHeight: 1.4, flex: 1 }}
          onClick={onEdit}
        >
          {task.title}
        </p>
        <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
            style={{ background: "none", border: "none", color: "#7d8590", cursor: "pointer", padding: "0 2px", fontSize: 13 }}
          >
            ✏️
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            style={{ background: "none", border: "none", color: "#7d8590", cursor: "pointer", padding: "0 2px", fontSize: 13 }}
          >
            🗑
          </button>
        </div>
      </div>

      {task.description && (
        <p
          style={{
            margin: "6px 0 0",
            fontSize: 12,
            color: "#7d8590",
            lineHeight: 1.4,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {task.description}
        </p>
      )}

      <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
        <span
          style={{
            fontSize: 11,
            padding: "2px 6px",
            borderRadius: 4,
            border: `1px solid ${PRIORITY_COLORS[task.priority]}44`,
            color: PRIORITY_COLORS[task.priority],
            background: `${PRIORITY_COLORS[task.priority]}11`,
          }}
        >
          {PRIORITY_LABELS[task.priority]}
        </span>
      </div>
    </div>
  );
}
