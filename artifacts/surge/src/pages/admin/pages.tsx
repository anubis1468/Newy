import { useState } from "react";
import { useAdminPages } from "@/hooks/use-admin";
import { AdminLayout } from "./layout";
import { Link, useNavigate } from "react-router-dom";
import { FileText, Edit2, Globe, Clock, Plus, X, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export function AdminPages() {
  const { data: pages, isLoading } = useAdminPages();
  const [showCreate, setShowCreate] = useState(false);
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleCreate = async () => {
    if (!slug || !title) {
      toast({ description: "Slug and title are required", variant: "destructive" });
      return;
    }
    const normalizedSlug = slug.replace(/^\/+/, "").replace(/\/+$/, "").toLowerCase().replace(/\s+/g, "-");
    setCreating(true);
    try {
      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ slug: normalizedSlug, title, description }),
      });
      if (res.status === 409) {
        toast({ description: "A page with that slug already exists", variant: "destructive" });
        return;
      }
      if (!res.ok) throw new Error("Failed to create page");
      const page = await res.json();
      await queryClient.invalidateQueries({ queryKey: ["admin-pages"] });
      toast({ description: `Page "${title}" created` });
      navigate(`/admin/editor/${page.id}`);
    } catch {
      toast({ description: "Failed to create page", variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  return (
    <AdminLayout>
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl max-w-md w-full mx-4 p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">Create New Page</h2>
              <button onClick={() => setShowCreate(false)} className="text-zinc-500 hover:text-zinc-200 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Page Title <span className="text-red-400">*</span></label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Home, About Us"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Slug <span className="text-red-400">*</span></label>
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="/about"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm font-mono text-zinc-100 focus:outline-none focus:border-violet-500"
                />
                <div className="text-[10px] text-zinc-600 mt-1">URL path where this page will be accessible</div>
              </div>
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder="Short description for SEO"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-violet-500 resize-none"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowCreate(false)}
                className="flex-1 px-4 py-2 text-sm border border-zinc-700 text-zinc-400 hover:text-zinc-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={creating}
                className="flex-1 px-4 py-2 text-sm bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Create Page
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Pages</h1>
            <p className="text-zinc-400 text-sm mt-1">Manage and edit site pages visually</p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" /> New Page
          </button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-36 bg-zinc-900 border border-zinc-800 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : pages?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <FileText className="w-12 h-12 text-zinc-700 mb-4" />
            <div className="text-zinc-400 font-medium">No pages yet</div>
            <div className="text-zinc-600 text-sm mt-1">Create your first page to get started</div>
            <button
              onClick={() => setShowCreate(true)}
              className="mt-5 flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" /> Create First Page
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pages?.map((page: {
              id: number;
              slug: string;
              title: string;
              description: string | null;
              isIndexed: boolean;
              createdAt: string;
              latestVersion: { status: string; createdAt: string } | null;
            }) => (
              <div
                key={page.id}
                className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-colors group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-9 h-9 bg-violet-500/10 rounded-lg flex items-center justify-center">
                    <FileText className="w-4.5 h-4.5 text-violet-400" style={{ width: 18, height: 18 }} />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {page.latestVersion && (
                      <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                        page.latestVersion.status === "published" ? "bg-green-500/10 text-green-400" :
                        page.latestVersion.status === "scheduled" ? "bg-amber-500/10 text-amber-400" :
                        "bg-zinc-700 text-zinc-400"
                      }`}>
                        {page.latestVersion.status}
                      </span>
                    )}
                    {page.isIndexed && <Globe className="w-3.5 h-3.5 text-zinc-500" />}
                  </div>
                </div>

                <div className="font-semibold text-zinc-200">{page.title}</div>
                <div className="text-xs text-zinc-500 font-mono mt-0.5">{page.slug}</div>
                {page.description && (
                  <p className="text-xs text-zinc-400 mt-2 line-clamp-2">{page.description}</p>
                )}

                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs text-zinc-600 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {page.latestVersion
                      ? `Updated ${new Date(page.latestVersion.createdAt).toLocaleDateString()}`
                      : "No versions yet"}
                  </span>
                  <Link
                    to={`/admin/editor/${page.id}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white text-xs rounded-lg transition-colors"
                  >
                    <Edit2 className="w-3 h-3" /> Edit
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
