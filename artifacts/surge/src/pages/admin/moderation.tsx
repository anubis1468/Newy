import { useState } from "react";
import { Link } from "react-router-dom";
import { useModerationFlags, useModerationAction } from "@/hooks/use-admin";
import { AdminLayout } from "./layout";
import { Shield, AlertTriangle, CheckCircle, Trash2, Ban, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-500/10 text-amber-400",
  dismissed: "bg-zinc-700 text-zinc-400",
  actioned: "bg-red-500/10 text-red-400",
};

export function AdminModeration() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useModerationFlags(page);
  const actionMut = useModerationAction();
  const { toast } = useToast();

  const handleAction = async (flagId: number, action: string) => {
    const labels: Record<string, string> = {
      dismiss: "Flag dismissed",
      delete_conversation: "Conversation deleted",
      ban_user: "User banned",
      warn_user: "User warned",
    };
    await actionMut.mutateAsync({ flagId, action });
    toast({ description: labels[action] ?? "Action taken" });
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-white">Content Moderation</h1>
          <p className="text-zinc-400 text-sm mt-1">Review and action flagged content</p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400">
                <th className="text-left px-4 py-3 font-medium">Conversation</th>
                <th className="text-left px-4 py-3 font-medium">Reason</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? [...Array(5)].map((_, i) => (
                    <tr key={i} className="border-b border-zinc-800/50">
                      {[...Array(5)].map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <div className="h-4 bg-zinc-800 rounded animate-pulse w-28" />
                        </td>
                      ))}
                    </tr>
                  ))
                : data?.flags?.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-16 text-zinc-500">
                      <Shield className="w-10 h-10 mx-auto mb-3 opacity-30" />
                      <p>No flags to review</p>
                    </td>
                  </tr>
                ) : data?.flags?.map((flag: {
                    id: number;
                    conversationId: number;
                    conversationTitle: string | null;
                    reason: string;
                    status: string;
                    createdAt: string;
                  }) => (
                    <tr key={flag.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="text-zinc-300 font-medium truncate max-w-[180px]">
                          {flag.conversationTitle ?? `Conv #${flag.conversationId}`}
                        </div>
                        <div className="text-zinc-600 text-xs">ID: {flag.conversationId}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="text-zinc-300 text-xs">{flag.reason}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[flag.status] ?? "bg-zinc-700 text-zinc-400"}`}>
                          {flag.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-500 text-xs">
                        {new Date(flag.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 justify-end">
                          <Link
                            to={`/chat/${flag.conversationId}`}
                            className="flex items-center gap-1 px-2 py-1 text-xs text-blue-400 hover:bg-blue-500/10 rounded transition-colors"
                            title="View conversation"
                            target="_blank"
                            rel="noreferrer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> View
                          </Link>
                          {flag.status === "pending" && (
                            <>
                              <button
                                onClick={() => handleAction(flag.id, "dismiss")}
                                className="flex items-center gap-1 px-2 py-1 text-xs text-green-400 hover:bg-green-500/10 rounded transition-colors"
                                title="Dismiss"
                              >
                                <CheckCircle className="w-3.5 h-3.5" /> Dismiss
                              </button>
                              <button
                                onClick={() => handleAction(flag.id, "delete_conversation")}
                                className="flex items-center gap-1 px-2 py-1 text-xs text-red-400 hover:bg-red-500/10 rounded transition-colors"
                                title="Delete conversation"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Delete
                              </button>
                              <button
                                onClick={() => handleAction(flag.id, "warn_user")}
                                className="flex items-center gap-1 px-2 py-1 text-xs text-amber-400 hover:bg-amber-500/10 rounded transition-colors"
                                title="Warn user"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" /> Warn
                              </button>
                              <button
                                onClick={() => handleAction(flag.id, "ban_user")}
                                className="flex items-center gap-1 px-2 py-1 text-xs text-red-400 hover:bg-red-500/10 rounded transition-colors"
                                title="Ban user"
                              >
                                <Ban className="w-3.5 h-3.5" /> Ban
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>

        {data && data.pages > 1 && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-500">Page {data.page} of {data.pages}</span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 text-sm bg-zinc-800 border border-zinc-700 rounded-lg text-zinc-400 hover:text-zinc-200 disabled:opacity-40 transition-colors flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                disabled={page === data.pages}
                className="px-3 py-1.5 text-sm bg-zinc-800 border border-zinc-700 rounded-lg text-zinc-400 hover:text-zinc-200 disabled:opacity-40 transition-colors flex items-center gap-1"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
