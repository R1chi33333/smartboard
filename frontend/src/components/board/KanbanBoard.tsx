import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import type { Task, TaskStatus } from "../../types";
import TaskCard from "./TaskCard";

const COLUMNS: { id: TaskStatus; label: string; color: string }[] = [
  { id: "todo", label: "To Do", color: "#7d8590" },
  { id: "in_progress", label: "In Progress", color: "#ffa657" },
  { id: "in_review", label: "In Review", color: "#58a6ff" },
  { id: "done", label: "Done", color: "#3fb950" },
];

interface Props {
  tasks: Task[];
  onMove: (taskId: string, status: TaskStatus, position: number) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onAddTask: (status: TaskStatus) => void;
}

export default function KanbanBoard({ tasks, onMove, onEdit, onDelete, onAddTask }: Props) {
  const getColumnTasks = (status: TaskStatus) =>
    tasks
      .filter((t) => t.status === status)
      .sort((a, b) => a.position - b.position);

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const { draggableId, destination } = result;
    onMove(draggableId, destination.droppableId as TaskStatus, destination.index);
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div style={{ display: "flex", gap: 16, overflowX: "auto", paddingBottom: 16 }}>
        {COLUMNS.map((col) => {
          const colTasks = getColumnTasks(col.id);
          return (
            <div
              key={col.id}
              style={{ minWidth: 280, flex: "0 0 280px" }}
            >
              {/* Column header */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 12,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      background: col.color,
                    }}
                  />
                  <span style={{ fontWeight: 600, fontSize: 13, color: "#e6edf3" }}>
                    {col.label}
                  </span>
                  <span
                    style={{
                      background: "#21262d",
                      color: "#7d8590",
                      borderRadius: 10,
                      padding: "1px 7px",
                      fontSize: 11,
                    }}
                  >
                    {colTasks.length}
                  </span>
                </div>
                <button
                  onClick={() => onAddTask(col.id)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#7d8590",
                    cursor: "pointer",
                    fontSize: 18,
                    lineHeight: 1,
                    padding: "0 4px",
                  }}
                  title="Add task"
                >
                  +
                </button>
              </div>

              {/* Droppable column */}
              <Droppable droppableId={col.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    style={{
                      minHeight: 80,
                      background: snapshot.isDraggingOver ? "#1c2128" : "transparent",
                      borderRadius: 8,
                      padding: 4,
                      transition: "background 0.15s",
                    }}
                  >
                    {colTasks.map((task, index) => (
                      <Draggable key={task.id} draggableId={task.id} index={index}>
                        {(drag, dragSnapshot) => (
                          <div
                            ref={drag.innerRef}
                            {...drag.draggableProps}
                            {...drag.dragHandleProps}
                            style={{
                              marginBottom: 8,
                              opacity: dragSnapshot.isDragging ? 0.85 : 1,
                              ...drag.draggableProps.style,
                            }}
                          >
                            <TaskCard
                              task={task}
                              onEdit={() => onEdit(task)}
                              onDelete={() => onDelete(task.id)}
                            />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
}
