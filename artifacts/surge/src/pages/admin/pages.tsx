import { useState } from "react";
import { useAdminPages } from "@/hooks/use-admin";
import { AdminLayout } from "./layout";
import { Link } from "react-router-dom";
import { FileText, Edit2, Globe, Clock, Plus } from "lucide-react";

export function AdminPages() {
  const { data: pages, isLoading } = useAdminPages();

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Pages</h1>
            <p className="text-zinc-400 text-sm mt-1">Manage and edit site pages visually</p>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-36 bg-zinc-900 border border-zinc-800 rounded-xl animate-pulse" />
            ))}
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
