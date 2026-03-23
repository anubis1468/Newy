import { useAdminStats } from "@/hooks/use-admin";
import { Users, MessageSquare, CalendarClock, TrendingUp, Zap, Activity, DollarSign } from "lucide-react";
import { AdminLayout } from "./layout";

function StatCard({ icon: Icon, label, value, sub, color = "violet" }: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
}) {
  const colors: Record<string, string> = {
    violet: "bg-violet-500/10 text-violet-400",
    blue: "bg-blue-500/10 text-blue-400",
    green: "bg-green-500/10 text-green-400",
    amber: "bg-amber-500/10 text-amber-400",
    pink: "bg-pink-500/10 text-pink-400",
  };
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${colors[color] ?? colors.violet}`}>
          <Icon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
        </div>
      </div>
      <div className="text-2xl font-bold text-white">{value.toLocaleString()}</div>
      <div className="text-sm text-zinc-400 mt-0.5">{label}</div>
      {sub && <div className="text-xs text-zinc-600 mt-1">{sub}</div>}
    </div>
  );
}

export function AdminDashboard() {
  const { data: stats, isLoading } = useAdminStats();

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-zinc-400 text-sm mt-1">Surge platform overview</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 h-28 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Users} label="Total Users" value={stats?.totalUsers ?? 0} color="violet" />
            <StatCard icon={Zap} label="Subscribers" value={stats?.subscribers ?? 0} sub="SuperSurge plan" color="amber" />
            <StatCard icon={DollarSign} label="Est. MRR" value={`$${Number(stats?.estimatedMrr ?? 0).toLocaleString()}`} sub="$20/mo per subscriber" color="green" />
            <StatCard icon={TrendingUp} label="Est. ARR" value={`$${Number(stats?.estimatedArr ?? 0).toLocaleString()}`} sub="Annualized revenue" color="green" />
            <StatCard icon={MessageSquare} label="Conversations Today" value={stats?.conversationsToday ?? 0} color="blue" />
            <StatCard icon={CalendarClock} label="Scheduled Tasks" value={stats?.tasksRun ?? 0} color="violet" />
            <StatCard icon={TrendingUp} label="Total Messages" value={stats?.totalMessages ?? 0} color="pink" />
            <StatCard icon={Activity} label="System Health" value={stats?.systemHealth?.api === "ok" ? "Healthy" : "Issue"} color="green" />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-zinc-300 mb-3">System Status</h2>
            <div className="space-y-2">
              {[
                { name: "API Server", status: stats?.systemHealth?.api === "ok" },
                { name: "Database", status: stats?.systemHealth?.db === "ok" },
                { name: "AI Streaming", status: true },
                { name: "Billing (Stripe)", status: Boolean(import.meta.env.VITE_STRIPE_PUBLIC_KEY) },
              ].map(({ name, status }) => (
                <div key={name} className="flex items-center justify-between py-1.5">
                  <span className="text-sm text-zinc-400">{name}</span>
                  <div className="flex items-center gap-1.5">
                    <div className={`w-2 h-2 rounded-full ${status ? "bg-green-500" : "bg-red-500"}`} />
                    <span className="text-xs text-zinc-500">{status ? "Operational" : "Down"}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-zinc-300 mb-3">Quick Actions</h2>
            <div className="space-y-2">
              {[
                { label: "Manage Users", href: "/admin/users" },
                { label: "Edit Pages", href: "/admin/pages" },
                { label: "Design Settings", href: "/admin/design" },
                { label: "Create Announcement", href: "/admin/announcements" },
                { label: "Review Flags", href: "/admin/moderation" },
                { label: "View Analytics", href: "/admin/analytics" },
              ].map(({ label, href }) => (
                <a
                  key={href}
                  href={href}
                  className="flex items-center justify-between py-1.5 text-sm text-zinc-400 hover:text-violet-400 transition-colors"
                >
                  <span>{label}</span>
                  <span>→</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
