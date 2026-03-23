import { useState } from "react";
import { useAnnouncements, useCreateAnnouncement, useUpdateAnnouncement, useDeleteAnnouncement } from "@/hooks/use-admin";
import { AdminLayout } from "./layout";
import { Plus, Edit2, Trash2, CheckCircle, XCircle, Megaphone } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type AnnType = "info" | "warning" | "success" | "error";
const TYPE_COLORS: Record<AnnType, string> = {
  info: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  warning: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  success: "bg-green-500/10 text-green-400 border-green-500/20",
  error: "bg-red-500/10 text-red-400 border-red-500/20",
};

function AnnForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: { title: string; body: string; type: string; isActive: boolean; startAt?: string; endAt?: string };
  onSave: (data: Record<string, unknown>) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [type, setType] = useState<AnnType>((initial?.type as AnnType) ?? "info");
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [startAt, setStartAt] = useState(initial?.startAt ?? "");
  const [endAt, setEndAt] = useState(initial?.endAt ?? "");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ title, body, type, isActive, startAt: startAt || null, endAt: endAt || null });
      }}
      className="space-y-4 bg-zinc-800 border border-zinc-700 rounded-xl p-5"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
            placeholder="Announcement title"
          />
        </div>
        <div className="flex items-end gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as AnnType)}
              className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
            >
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="success">Success</option>
              <option value="error">Error</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer pb-1.5">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="rounded" />
            Active
          </label>
        </div>
      </div>

      <div>
        <label className="block text-xs text-zinc-400 mb-1">Message</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
          rows={3}
          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-violet-500 resize-none"
          placeholder="Announcement body text..."
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Start At (optional)</label>
          <input
            type="datetime-local"
            value={startAt}
            onChange={(e) => setStartAt(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
          />
        </div>
        <div>
          <label className="block text-xs text-zinc-400 mb-1">End At (optional)</label>
          <input
            type="datetime-local"
            value={endAt}
            onChange={(e) => setEndAt(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
          />
        </div>
      </div>

      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onCancel} className="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200 transition-colors">
          Cancel
        </button>
        <button type="submit" className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm rounded-lg transition-colors">
          Save Announcement
        </button>
      </div>
    </form>
  );
}

export function AdminAnnouncements() {
  const { data: announcements, isLoading } = useAnnouncements();
  const createMut = useCreateAnnouncement();
  const updateMut = useUpdateAnnouncement();
  const deleteMut = useDeleteAnnouncement();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const handleCreate = async (data: Record<string, unknown>) => {
    await createMut.mutateAsync(data);
    toast({ description: "Announcement created" });
    setShowForm(false);
  };

  const handleUpdate = async (id: number, data: Record<string, unknown>) => {
    await updateMut.mutateAsync({ id, ...data });
    toast({ description: "Announcement updated" });
    setEditingId(null);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this announcement?")) return;
    await deleteMut.mutateAsync(id);
    toast({ description: "Announcement deleted" });
  };

  const handleToggle = async (ann: { id: number; title: string; body: string; type: string; isActive: boolean }) => {
    await updateMut.mutateAsync({ id: ann.id, isActive: !ann.isActive });
    toast({ description: ann.isActive ? "Deactivated" : "Activated" });
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Announcements</h1>
            <p className="text-zinc-400 text-sm mt-1">Banner messages shown to all users</p>
          </div>
          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" /> New Announcement
            </button>
          )}
        </div>

        {showForm && (
          <AnnForm onSave={handleCreate} onCancel={() => setShowForm(false)} />
        )}

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-20 bg-zinc-900 border border-zinc-800 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : announcements?.length === 0 ? (
          <div className="text-center py-16 text-zinc-500">
            <Megaphone className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>No announcements yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {announcements?.map((ann: {
              id: number;
              title: string;
              body: string;
              type: string;
              isActive: boolean;
              startAt: string | null;
              endAt: string | null;
              createdAt: string;
            }) => (
              editingId === ann.id ? (
                <AnnForm
                  key={ann.id}
                  initial={{ title: ann.title, body: ann.body, type: ann.type, isActive: ann.isActive, startAt: ann.startAt ?? "", endAt: ann.endAt ?? "" }}
                  onSave={(d) => handleUpdate(ann.id, d)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <div key={ann.id} className={`border rounded-xl p-4 ${TYPE_COLORS[ann.type as AnnType] ?? TYPE_COLORS.info}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{ann.title}</span>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full uppercase tracking-wider ${TYPE_COLORS[ann.type as AnnType]}`}>
                          {ann.type}
                        </span>
                        {!ann.isActive && (
                          <span className="text-xs px-1.5 py-0.5 rounded-full bg-zinc-700 text-zinc-400">inactive</span>
                        )}
                      </div>
                      <p className="text-xs mt-1 opacity-80">{ann.body}</p>
                      <div className="flex gap-3 mt-1 text-xs opacity-60">
                        <span>{new Date(ann.createdAt).toLocaleDateString()}</span>
                        {ann.startAt && <span>From: {new Date(ann.startAt).toLocaleDateString()}</span>}
                        {ann.endAt && <span>Until: {new Date(ann.endAt).toLocaleDateString()}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => handleToggle(ann)} className="p-1.5 opacity-70 hover:opacity-100 transition-opacity" title={ann.isActive ? "Deactivate" : "Activate"}>
                        {ann.isActive ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                      </button>
                      <button onClick={() => setEditingId(ann.id)} className="p-1.5 opacity-70 hover:opacity-100 transition-opacity">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(ann.id)} className="p-1.5 opacity-70 hover:opacity-100 text-red-400 transition-opacity">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
