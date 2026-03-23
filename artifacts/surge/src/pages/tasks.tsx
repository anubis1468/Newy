import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout";
import { useListTasks, useCreateTask, useDeleteTask, useUpdateTask, useClearTaskNotifications, getListTasksQueryKey, Task } from "@workspace/api-client-react";
import { Plus, Clock, Trash2, PlayCircle, PauseCircle, Edit2, ChevronDown, Bell, BellOff, Lock } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { formatTimeRelative, cn } from "@/lib/utils";
import { Dialog, DialogContent } from "@/components/ui/dialog";

type Schedule = "hourly"|"daily"|"weekly"|"monthly";
type ModelType = "auto"|"fast"|"expert"|"heavy";
type NotificationType = "in-app"|"email"|"none";

interface TaskFormState {
  name: string;
  prompt: string;
  schedule: Schedule;
  model: ModelType;
  notificationType: NotificationType;
}

const DEFAULT_FORM: TaskFormState = {
  name: "",
  prompt: "",
  schedule: "daily",
  model: "auto",
  notificationType: "in-app",
};

export function TasksPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: tasks, isLoading } = useListTasks();
  const clearNotifMutation = useClearTaskNotifications();

  // Clear notifications when user lands on the Tasks page
  useEffect(() => {
    clearNotifMutation.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const deleteMutation = useDeleteTask({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() }),
    }
  });
  const updateMutation = useUpdateTask({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() }),
    }
  });
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const handleToggle = (id: number, active: boolean) => {
    updateMutation.mutate({ id, data: { isActive: active } });
  };

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto p-4 sm:p-8 h-full flex flex-col">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Scheduled Tasks</h1>
            <p className="text-muted-foreground mt-1">Automate recurring prompts and get notified when they run</p>
          </div>
          <button
            onClick={() => setIsNewModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold shadow-md hover:scale-105 active:scale-95 transition-all"
          >
            <Plus className="w-5 h-5" /> New Task
          </button>
        </div>

        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !tasks || tasks.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center max-w-md mx-auto">
            <div className="w-24 h-24 rounded-full bg-accent/50 flex items-center justify-center mb-8">
              <Clock className="w-12 h-12 text-muted-foreground/50" />
            </div>
            <h2 className="text-2xl font-bold mb-3">Automate your workflows</h2>
            <p className="text-muted-foreground mb-8">Schedule Surge to run prompts automatically on a recurring basis and get notified when results are ready.</p>
            <button onClick={() => setIsNewModalOpen(true)} className="px-6 py-3 bg-card border border-border hover:bg-accent rounded-xl font-semibold transition-colors">
              Create your first task
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onDelete={(id) => deleteMutation.mutate({ id })}
                onToggle={handleToggle}
                onEdit={(t) => setEditingTask(t)}
              />
            ))}
          </div>
        )}
      </div>

      <TaskModal
        open={isNewModalOpen}
        onOpenChange={setIsNewModalOpen}
        mode="create"
      />

      {editingTask && (
        <TaskModal
          open={Boolean(editingTask)}
          onOpenChange={(open) => { if (!open) setEditingTask(null); }}
          mode="edit"
          task={editingTask}
        />
      )}
    </AppLayout>
  );
}

function TaskCard({
  task,
  onDelete,
  onToggle,
  onEdit,
}: {
  task: Task;
  onDelete: (id: number) => void;
  onToggle: (id: number, active: boolean) => void;
  onEdit: (task: Task) => void;
}) {
  const notifIcon = task.notificationType === "none" ? BellOff : Bell;
  const NotifIcon = notifIcon;

  return (
    <div className={cn(
      "bg-card border rounded-2xl p-5 shadow-sm transition-all duration-300 relative group flex flex-col",
      task.isActive ? "border-border hover:border-primary/50 hover:shadow-md" : "border-border/50 opacity-70 bg-background/50"
    )}>
      <div className="flex items-start justify-between mb-3">
        <h3 className="font-bold text-lg leading-tight line-clamp-1 pr-2">{task.name}</h3>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onEdit(task)}
            className="p-1.5 rounded-md hover:bg-accent text-muted-foreground transition-colors opacity-0 group-hover:opacity-100"
            title="Edit task"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => onToggle(task.id, !task.isActive)}
            className="p-1.5 rounded-md hover:bg-accent text-muted-foreground transition-colors"
            title={task.isActive ? "Pause task" : "Resume task"}
          >
            {task.isActive ? <PauseCircle className="w-5 h-5" /> : <PlayCircle className="w-5 h-5" />}
          </button>
          <button
            onClick={() => onDelete(task.id)}
            className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100"
            title="Delete task"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <p className="text-sm text-muted-foreground line-clamp-2 mb-4 flex-1">
        <span className="font-mono text-xs opacity-70 mr-2 border border-border rounded px-1">{task.model}</span>
        {task.prompt}
      </p>

      {/* Task run history */}
      {task.lastResult && (
        <div className="mb-4 p-3 bg-accent/30 rounded-xl border border-border/40">
          <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5">
            <Clock className="w-3 h-3" />
            <span>Last run: {formatTimeRelative(task.lastRunAt)}</span>
          </div>
          <p className="text-xs text-foreground/80 line-clamp-2 font-mono leading-relaxed">{task.lastResult}</p>
        </div>
      )}

      <div className="flex items-center justify-between text-xs font-medium pt-4 border-t border-border/50">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent text-foreground">
            <Clock className="w-3.5 h-3.5" />
            <span className="capitalize">{task.schedule}</span>
          </div>
          <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-accent text-muted-foreground" title={`Notifications: ${task.notificationType ?? "in-app"}`}>
            <NotifIcon className="w-3 h-3" />
          </div>
        </div>
        <div className="text-muted-foreground text-right">
          {task.lastRunAt ? (
            <div>Last: {formatTimeRelative(task.lastRunAt)}</div>
          ) : (
            <div>Next: {formatTimeRelative(task.nextRunAt)}</div>
          )}
        </div>
      </div>
    </div>
  );
}

function TaskModal({
  open,
  onOpenChange,
  mode,
  task,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  task?: Task;
}) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isPaidUser = user?.plan === "supersurge";
  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
  const createMutation = useCreateTask({ mutation: { onSuccess: invalidate } });
  const updateMutation = useUpdateTask({ mutation: { onSuccess: invalidate } });

  const [form, setForm] = useState<TaskFormState>(() => ({
    name: task?.name ?? "",
    prompt: task?.prompt ?? "",
    schedule: (task?.schedule as Schedule) ?? "daily",
    model: (task?.model as ModelType) ?? "auto",
    notificationType: (task?.notificationType as NotificationType) ?? "in-app",
  }));

  const set = <K extends keyof TaskFormState>(k: K, v: TaskFormState[K]) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "create") {
      await createMutation.mutateAsync({ data: form });
    } else if (task) {
      await updateMutation.mutateAsync({ id: task.id, data: form });
    }
    onOpenChange(false);
  };

  const isPending = createMutation.isPending || updateMutation.isPending;
  const title = mode === "create" ? "Create Task" : "Edit Task";

  const SCHEDULE_OPTIONS: { value: Schedule; label: string; desc: string }[] = [
    { value: "hourly", label: "Hourly", desc: "Runs every hour" },
    { value: "daily", label: "Daily", desc: "Runs once a day" },
    { value: "weekly", label: "Weekly", desc: "Runs once a week" },
    { value: "monthly", label: "Monthly", desc: "Runs once a month" },
  ];

  const NOTIFICATION_OPTIONS: { value: NotificationType; label: string; icon: React.ElementType }[] = [
    { value: "in-app", label: "In-App", icon: Bell },
    { value: "email", label: "Email", icon: Bell },
    { value: "none", label: "None", icon: BellOff },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border-border rounded-2xl shadow-2xl p-6">
        <h2 className="text-2xl font-bold mb-6">{title}</h2>
        <form onSubmit={handleSubmit} className="space-y-5">

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-muted-foreground">Task Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              placeholder="Daily morning brief"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-muted-foreground">Prompt</label>
            <textarea
              required
              value={form.prompt}
              onChange={(e) => set("prompt", e.target.value)}
              rows={3}
              className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none resize-none"
              placeholder="Summarize the top tech news today..."
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">Schedule</label>
            <div className="grid grid-cols-2 gap-2">
              {SCHEDULE_OPTIONS.map(({ value, label, desc }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => set("schedule", value)}
                  className={cn(
                    "p-3 rounded-xl border text-left transition-all",
                    form.schedule === value
                      ? "border-primary bg-primary/5 text-foreground"
                      : "border-border text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <div className="font-medium text-sm">{label}</div>
                  <div className="text-xs opacity-70">{desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-muted-foreground">Model</label>
              <div className="flex flex-col gap-1.5">
                {([
                  { value: "auto" as ModelType, label: "Auto", paid: false },
                  { value: "fast" as ModelType, label: "Fast", paid: false },
                  { value: "expert" as ModelType, label: "Expert", paid: true },
                  { value: "heavy" as ModelType, label: "Deep Think", paid: true },
                ]).map(({ value, label, paid }) => {
                  const locked = paid && !isPaidUser;
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={locked}
                      onClick={() => !locked && set("model", value)}
                      title={locked ? "Requires SuperSurge subscription" : undefined}
                      className={cn(
                        "flex items-center justify-between px-3 py-2 rounded-xl border text-sm transition-all",
                        form.model === value && !locked ? "border-primary bg-primary/5 font-semibold" : "border-border",
                        locked ? "opacity-50 cursor-not-allowed bg-background" : "hover:bg-accent cursor-pointer"
                      )}
                    >
                      <span>{label}</span>
                      {locked && <Lock className="w-3.5 h-3.5 text-muted-foreground" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-muted-foreground">Notifications</label>
              <div className="relative">
                <select
                  value={form.notificationType}
                  onChange={(e) => set("notificationType", e.target.value as NotificationType)}
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-xl outline-none appearance-none pr-8"
                >
                  {NOTIFICATION_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="px-5 py-2.5 text-sm font-medium hover:bg-accent rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              {isPending ? "Saving..." : mode === "create" ? "Create Task" : "Save Changes"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
