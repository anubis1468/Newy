import { useState } from "react";
import { useAdminUsers, useAdminUser, useSetUserRole, useBanUser, useUpdateUser } from "@/hooks/use-admin";
import { AdminLayout } from "./layout";
import { Search, ChevronLeft, ChevronRight, Shield, Ban, MoreVertical, X, MessageSquare, Edit3, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const ROLES = ["none", "viewer", "editor", "super_admin"] as const;
const ROLE_COLORS: Record<string, string> = {
  super_admin: "text-violet-400 bg-violet-500/10",
  editor: "text-blue-400 bg-blue-500/10",
  viewer: "text-green-400 bg-green-500/10",
};

type UserRow = {
  id: number;
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
  plan: string;
  role: string | null;
  createdAt: string;
  lastActiveAt: string | null;
};

function UserDetailPanel({ userId, onClose }: { userId: number; onClose: () => void }) {
  const { data: user, isLoading } = useAdminUser(userId);
  const updateMut = useUpdateUser();
  const { toast } = useToast();
  const [editName, setEditName] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [editPlan, setEditPlan] = useState("");
  const [editingPlan, setEditingPlan] = useState(false);

  const handleSaveName = async () => {
    if (!editName.trim()) return;
    await updateMut.mutateAsync({ userId, displayName: editName.trim() });
    toast({ description: "Display name updated" });
    setEditingName(false);
  };

  const handleSavePlan = async () => {
    await updateMut.mutateAsync({ userId, plan: editPlan });
    toast({ description: "Plan updated" });
    setEditingPlan(false);
  };

  return (
    <aside className="w-80 shrink-0 border-l border-zinc-800 bg-zinc-900 overflow-y-auto flex flex-col">
      <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
        <h2 className="text-sm font-semibold text-white">User Details</h2>
        <button onClick={onClose} className="text-zinc-500 hover:text-zinc-200 transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : user ? (
        <div className="flex-1 p-5 space-y-5">
          {/* Avatar + name */}
          <div className="flex flex-col items-center gap-3 text-center">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} className="w-16 h-16 rounded-full" alt="" />
            ) : (
              <div className="w-16 h-16 rounded-full bg-violet-600/30 flex items-center justify-center text-violet-400 text-2xl font-bold">
                {user.displayName?.[0]?.toUpperCase()}
              </div>
            )}
            <div>
              <div className="text-zinc-200 font-semibold">{user.displayName}</div>
              <div className="text-xs text-zinc-500">{user.email ?? "OAuth user"}</div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-zinc-800 rounded-lg p-3 text-center">
              <div className="text-lg font-bold text-white">{user.conversationCount ?? 0}</div>
              <div className="text-xs text-zinc-500 mt-0.5 flex items-center justify-center gap-1">
                <MessageSquare className="w-3 h-3" /> Conversations
              </div>
            </div>
            <div className="bg-zinc-800 rounded-lg p-3 text-center">
              <div className="text-sm font-bold text-white capitalize">{user.plan}</div>
              <div className="text-xs text-zinc-500 mt-0.5">Plan</div>
            </div>
          </div>

          {/* Editable fields */}
          <div className="space-y-4">
            <div>
              <div className="text-xs font-medium text-zinc-400 mb-1.5">Display Name</div>
              {editingName ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 bg-zinc-800 border border-zinc-600 rounded px-2 py-1.5 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
                    onKeyDown={(e) => e.key === "Enter" && handleSaveName()}
                    autoFocus
                  />
                  <button onClick={handleSaveName} className="p-1.5 bg-violet-600 hover:bg-violet-500 rounded text-white">
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => setEditingName(false)} className="p-1.5 bg-zinc-700 hover:bg-zinc-600 rounded text-zinc-400">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-300">{user.displayName}</span>
                  <button
                    onClick={() => { setEditName(user.displayName); setEditingName(true); }}
                    className="p-1 text-zinc-600 hover:text-zinc-300 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div>
              <div className="text-xs font-medium text-zinc-400 mb-1.5">Plan</div>
              {editingPlan ? (
                <div className="flex gap-2">
                  <select
                    value={editPlan}
                    onChange={(e) => setEditPlan(e.target.value)}
                    className="flex-1 bg-zinc-800 border border-zinc-600 rounded px-2 py-1.5 text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
                  >
                    <option value="free">free</option>
                    <option value="supersurge">supersurge</option>
                  </select>
                  <button onClick={handleSavePlan} className="p-1.5 bg-violet-600 hover:bg-violet-500 rounded text-white">
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => setEditingPlan(false)} className="p-1.5 bg-zinc-700 hover:bg-zinc-600 rounded text-zinc-400">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    user.plan === "supersurge" ? "bg-amber-500/10 text-amber-400" :
                    user.plan === "banned" ? "bg-red-500/10 text-red-400" :
                    "bg-zinc-700 text-zinc-400"
                  }`}>
                    {user.plan}
                  </span>
                  {user.plan !== "banned" && (
                    <button
                      onClick={() => { setEditPlan(user.plan === "supersurge" ? "supersurge" : "free"); setEditingPlan(true); }}
                      className="p-1 text-zinc-600 hover:text-zinc-300 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div>
              <div className="text-xs font-medium text-zinc-400 mb-1">Member since</div>
              <div className="text-sm text-zinc-300">{new Date(user.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</div>
            </div>

            {user.role && (
              <div>
                <div className="text-xs font-medium text-zinc-400 mb-1">Admin role</div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${ROLE_COLORS[user.role] ?? "bg-zinc-700 text-zinc-400"}`}>
                  {user.role.replace("_", " ")}
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-zinc-500 text-sm">User not found</div>
      )}
    </aside>
  );
}

export function AdminUsers() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);

  const { data, isLoading } = useAdminUsers(page, search);
  const setRoleMut = useSetUserRole();
  const banMut = useBanUser();
  const { toast } = useToast();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const handleRole = async (userId: number, role: string) => {
    await setRoleMut.mutateAsync({ userId, role });
    toast({ description: `Role updated` });
    setOpenMenu(null);
  };

  const handleBan = async (userId: number, banned: boolean) => {
    await banMut.mutateAsync({ userId, banned });
    toast({ description: banned ? "User banned" : "User unbanned" });
    setOpenMenu(null);
  };

  return (
    <AdminLayout>
      <div className="flex gap-5 h-full">
        <div className="flex-1 min-w-0 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">Users</h1>
              <p className="text-zinc-400 text-sm mt-1">{data?.total ?? 0} total users</p>
            </div>
          </div>

          {/* Search */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by email or name..."
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg pl-9 pr-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
              />
            </div>
            <button type="submit" className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm rounded-lg transition-colors">
              Search
            </button>
          </form>

          {/* Table */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400">
                  <th className="text-left px-4 py-3 font-medium">User</th>
                  <th className="text-left px-4 py-3 font-medium">Plan</th>
                  <th className="text-left px-4 py-3 font-medium">Role</th>
                  <th className="text-left px-4 py-3 font-medium">Joined</th>
                  <th className="text-left px-4 py-3 font-medium">Last Active</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? [...Array(8)].map((_, i) => (
                      <tr key={i} className="border-b border-zinc-800/50">
                        {[...Array(6)].map((_, j) => (
                          <td key={j} className="px-4 py-3">
                            <div className="h-4 bg-zinc-800 rounded animate-pulse w-24" />
                          </td>
                        ))}
                      </tr>
                    ))
                  : data?.users?.map((u: UserRow) => (
                      <tr
                        key={u.id}
                        onClick={() => setSelectedUserId(selectedUserId === u.id ? null : u.id)}
                        className={`border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors cursor-pointer ${selectedUserId === u.id ? "bg-violet-600/5" : ""}`}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {u.avatarUrl ? (
                              <img src={u.avatarUrl} className="w-8 h-8 rounded-full" alt="" />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-violet-600/30 flex items-center justify-center text-violet-400 text-xs font-bold">
                                {u.displayName?.[0]?.toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="text-zinc-200 font-medium">{u.displayName}</div>
                              <div className="text-zinc-500 text-xs">{u.email ?? "OAuth"}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            u.plan === "supersurge" ? "bg-amber-500/10 text-amber-400" :
                            u.plan === "banned" ? "bg-red-500/10 text-red-400" :
                            "bg-zinc-700 text-zinc-400"
                          }`}>
                            {u.plan}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {u.role ? (
                            <span className={`text-xs px-2 py-0.5 rounded-full ${ROLE_COLORS[u.role] ?? "bg-zinc-700 text-zinc-400"}`}>
                              {u.role.replace("_", " ")}
                            </span>
                          ) : (
                            <span className="text-xs text-zinc-600">user</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-zinc-500 text-xs">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-zinc-500 text-xs">
                          {u.lastActiveAt
                            ? new Date(u.lastActiveAt).toLocaleDateString()
                            : <span className="text-zinc-700">Never</span>}
                        </td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <div className="relative">
                            <button
                              onClick={() => setOpenMenu(openMenu === u.id ? null : u.id)}
                              className="p-1.5 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-700 rounded transition-colors"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>
                            {openMenu === u.id && (
                              <div className="absolute right-0 top-8 z-20 bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl min-w-[180px] py-1">
                                <div className="px-3 py-1.5 text-xs text-zinc-500 uppercase tracking-wider">Set Role</div>
                                {ROLES.map((role) => (
                                  <button
                                    key={role}
                                    onClick={() => handleRole(u.id, role)}
                                    className="w-full text-left px-3 py-1.5 text-sm text-zinc-300 hover:bg-zinc-700 transition-colors flex items-center gap-2"
                                  >
                                    <Shield className="w-3.5 h-3.5 text-zinc-500" />
                                    {role === "none" ? "Remove admin" : role.replace("_", " ")}
                                  </button>
                                ))}
                                <div className="border-t border-zinc-700 mt-1 pt-1">
                                  <button
                                    onClick={() => handleBan(u.id, u.plan !== "banned")}
                                    className="w-full text-left px-3 py-1.5 text-sm text-red-400 hover:bg-zinc-700 transition-colors flex items-center gap-2"
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                    {u.plan === "banned" ? "Unban user" : "Ban user"}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {data && data.pages > 1 && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-zinc-500">
                Page {data.page} of {data.pages}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-sm bg-zinc-800 border border-zinc-700 rounded-lg text-zinc-400 hover:text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                  disabled={page === data.pages}
                  className="px-3 py-1.5 text-sm bg-zinc-800 border border-zinc-700 rounded-lg text-zinc-400 hover:text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User detail panel */}
        {selectedUserId !== null && (
          <UserDetailPanel userId={selectedUserId} onClose={() => setSelectedUserId(null)} />
        )}
      </div>
    </AdminLayout>
  );
}
