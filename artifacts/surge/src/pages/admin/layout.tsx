import { ReactNode, useState } from "react";
import { Link, useLocation, Navigate } from "react-router-dom";
import { useAdminRole } from "@/hooks/use-admin";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Users, FileText, Palette, Megaphone,
  Shield, BarChart3, ChevronLeft, ChevronRight, LogOut,
  Sparkles, AlertCircle
} from "lucide-react";

const ALL_NAV = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/admin", roles: ["super_admin", "editor", "viewer"] },
  { icon: Users, label: "Users", path: "/admin/users", roles: ["super_admin", "editor"] },
  { icon: FileText, label: "Pages", path: "/admin/pages", roles: ["super_admin", "editor"] },
  { icon: Palette, label: "Design", path: "/admin/design", roles: ["super_admin", "editor"] },
  { icon: Megaphone, label: "Announcements", path: "/admin/announcements", roles: ["super_admin", "editor"] },
  { icon: Shield, label: "Moderation", path: "/admin/moderation", roles: ["super_admin", "editor"] },
  { icon: BarChart3, label: "Analytics", path: "/admin/analytics", roles: ["super_admin", "editor", "viewer"] },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const { data: roleData, isLoading, error } = useAdminRole();
  const { user, logout } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !roleData?.role) {
    return <Navigate to="/chat" replace />;
  }

  const role = roleData.role as string;
  const isViewer = role === "viewer";

  const NAV = ALL_NAV.filter((n) => n.roles.includes(role));

  const restrictedPaths = isViewer
    ? ["/admin/users", "/admin/pages", "/admin/editor", "/admin/design", "/admin/announcements", "/admin/moderation"]
    : [];
  const isRestricted = restrictedPaths.some((p) => location.pathname.startsWith(p));
  if (isViewer && isRestricted) {
    return <Navigate to="/admin/analytics" replace />;
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex">
      {/* Sidebar */}
      <aside
        className={cn(
          "flex flex-col border-r border-zinc-800 bg-zinc-900 transition-all duration-200 shrink-0",
          collapsed ? "w-16" : "w-56"
        )}
      >
        {/* Logo */}
        <div className={cn("flex items-center gap-3 px-4 py-4 border-b border-zinc-800", collapsed && "justify-center px-2")}>
          <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          {!collapsed && (
            <div>
              <div className="text-sm font-bold text-white">Surge</div>
              <div className="text-xs text-zinc-400 capitalize">{role.replace("_", " ")}</div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 space-y-0.5 overflow-y-auto">
          {NAV.map(({ icon: Icon, label, path }) => {
            const active = path === "/admin"
              ? location.pathname === "/admin"
              : location.pathname.startsWith(path);
            return (
              <Link
                key={path}
                to={path}
                className={cn(
                  "flex items-center gap-3 mx-2 px-3 py-2 rounded-lg text-sm transition-colors",
                  active
                    ? "bg-violet-600/20 text-violet-400"
                    : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800",
                  collapsed && "justify-center px-2"
                )}
                title={collapsed ? label : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span>{label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Bottom actions */}
        <div className={cn("border-t border-zinc-800 py-3 space-y-0.5", collapsed && "flex flex-col items-center")}>
          <Link
            to="/chat"
            className={cn(
              "flex items-center gap-3 mx-2 px-3 py-2 rounded-lg text-sm text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors",
              collapsed && "justify-center px-2 mx-0 w-10"
            )}
            title={collapsed ? "Back to App" : undefined}
          >
            <ChevronLeft className="w-4 h-4" />
            {!collapsed && <span>Back to App</span>}
          </Link>
          <button
            onClick={logout}
            className={cn(
              "w-full flex items-center gap-3 mx-2 px-3 py-2 rounded-lg text-sm text-zinc-400 hover:text-red-400 hover:bg-zinc-800 transition-colors",
              collapsed && "justify-center px-2 mx-0 w-10"
            )}
            title={collapsed ? "Logout" : undefined}
          >
            <LogOut className="w-4 h-4" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="absolute bottom-28 -right-3 w-6 h-6 rounded-full bg-zinc-700 border border-zinc-600 flex items-center justify-center hover:bg-zinc-600 transition-colors z-10"
          style={{ left: collapsed ? "52px" : "212px", position: "fixed", bottom: "28px" }}
        >
          {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-zinc-950/90 backdrop-blur border-b border-zinc-800 px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Admin Panel</span>
          </div>
          <div className="flex items-center gap-2">
            {user?.avatarUrl && <img src={user.avatarUrl} className="w-7 h-7 rounded-full" alt="" />}
            <span className="text-sm text-zinc-300">{user?.displayName}</span>
          </div>
        </div>

        {/* Page content */}
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
