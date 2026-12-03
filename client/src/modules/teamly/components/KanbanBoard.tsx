import React from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
  type DragEndEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Badge } from "@/components/ui/badge";
import { TASK_STATUSES, TASK_STATUS_LABELS, type TaskStatus } from "@shared/teamly";
import { Calendar, Clock, GripVertical, Link2, MessageSquare } from "lucide-react";

export interface KanbanTaskItem {
  id: string;
  title: string;
  description: string;
  assigneeStudentId: string | null;
  assigneeName: string;
  assigneeColor: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: TaskStatus;
  dueDateIso: string;
  estimatedHours: number;
  tags: string[];
  dependencyTaskIds: string[];
  comments: Array<{
    id: string;
    authorName: string;
    authorColor: string;
    content: string;
    createdAt: Date | string;
  }>;
}

const PRIORITY_STYLE: Record<KanbanTaskItem["priority"], string> = {
  urgent: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
  high: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  medium: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
  low: "bg-muted text-muted-foreground border-border",
};

const COLUMN_ACCENT: Record<TaskStatus, string> = {
  backlog: "bg-slate-400",
  todo: "bg-sky-500",
  in_progress: "bg-[var(--teamly)]",
  in_review: "bg-amber-500",
  completed: "bg-emerald-500",
};

function DraggableTaskCard({
  task,
  onSelect,
  onStatusChange,
}: {
  task: KanbanTaskItem;
  onSelect: (task: KanbanTaskItem) => void;
  onStatusChange: (taskId: string, nextStatus: TaskStatus) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { status: task.status },
  });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-lg border border-border bg-card p-3 shadow-2xs transition-shadow hover:border-[var(--teamly)]/50 ${
        isDragging ? "opacity-60 shadow-lg ring-2 ring-[var(--teamly)]" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelect(task)}
          className="text-left text-xs font-semibold text-foreground leading-snug hover:text-[var(--teamly)] transition-colors flex-1"
        >
          {task.title}
        </button>
        <button
          type="button"
          {...listeners}
          {...attributes}
          aria-label={`Drag task ${task.title}`}
          className="text-muted-foreground hover:text-foreground p-0.5 rounded shrink-0 cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${PRIORITY_STYLE[task.priority]}`}
        >
          {task.priority}
        </span>
        {task.tags.slice(0, 2).map(tag => (
          <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 py-0">
            {tag}
          </Badge>
        ))}
        {task.dependencyTaskIds.length > 0 && (
          <span
            title={`Depends on ${task.dependencyTaskIds.length} task(s)`}
            className="inline-flex items-center gap-0.5 text-[10px] text-amber-600 dark:text-amber-400"
          >
            <Link2 className="h-3 w-3" />
            {task.dependencyTaskIds.length}
          </span>
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white shrink-0"
            style={{ backgroundColor: task.assigneeColor }}
          >
            {task.assigneeName.slice(0, 1).toUpperCase()}
          </span>
          <span className="truncate">{task.assigneeName}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0 font-telemetry text-[10px]">
          <span className="inline-flex items-center gap-0.5">
            <Clock className="h-3 w-3" />
            {task.estimatedHours}h
          </span>
          {task.comments.length > 0 && (
            <span className="inline-flex items-center gap-0.5">
              <MessageSquare className="h-3 w-3" />
              {task.comments.length}
            </span>
          )}
        </div>
      </div>

      <div className="mt-2 pt-2 border-t border-border/60 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground font-telemetry">
          <Calendar className="h-3 w-3" />
          {new Date(task.dueDateIso).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          })}
        </span>
        <select
          aria-label={`Change status for ${task.title}`}
          value={task.status}
          onChange={e => onStatusChange(task.id, e.target.value as TaskStatus)}
          className="rounded border border-border bg-background px-1.5 py-0.5 text-[10px] text-foreground"
        >
          {TASK_STATUSES.map(st => (
            <option key={st} value={st}>
              {TASK_STATUS_LABELS[st]}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function KanbanColumn({
  status,
  tasks,
  onSelectTask,
  onStatusChange,
}: {
  status: TaskStatus;
  tasks: KanbanTaskItem[];
  onSelectTask: (task: KanbanTaskItem) => void;
  onStatusChange: (taskId: string, nextStatus: TaskStatus) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-xl border p-2.5 min-h-[340px] transition-colors ${
        isOver
          ? "border-[var(--teamly)] bg-[var(--teamly-muted)]/40"
          : "border-border bg-muted/30"
      }`}
    >
      <div className="flex items-center justify-between px-1 pb-2.5">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${COLUMN_ACCENT[status]}`} />
          <span className="text-xs font-semibold text-foreground">
            {TASK_STATUS_LABELS[status]}
          </span>
        </div>
        <span className="font-telemetry rounded-full bg-card border border-border px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
          {tasks.length}
        </span>
      </div>

      <div className="space-y-2 flex-1">
        {tasks.map(task => (
          <DraggableTaskCard
            key={task.id}
            task={task}
            onSelect={onSelectTask}
            onStatusChange={onStatusChange}
          />
        ))}
        {tasks.length === 0 && (
          <div className="rounded-lg border border-dashed border-border/80 p-4 text-center text-[11px] text-muted-foreground">
            Drop tasks here
          </div>
        )}
      </div>
    </div>
  );
}

export function KanbanBoard({
  tasks,
  onMoveTask,
  onSelectTask,
}: {
  tasks: KanbanTaskItem[];
  onMoveTask: (taskId: string, newStatus: TaskStatus) => void;
  onSelectTask: (task: KanbanTaskItem) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const targetStatus = over.id as TaskStatus;
    if (!TASK_STATUSES.includes(targetStatus)) return;
    const dragged = tasks.find(t => t.id === active.id);
    if (!dragged || dragged.status === targetStatus) return;
    onMoveTask(dragged.id, targetStatus);
  };

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-3">
        {TASK_STATUSES.map(status => (
          <KanbanColumn
            key={status}
            status={status}
            tasks={tasks.filter(t => t.status === status)}
            onSelectTask={onSelectTask}
            onStatusChange={onMoveTask}
          />
        ))}
      </div>
    </DndContext>
  );
}
