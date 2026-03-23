import {
  useAnalyticsUsers,
  useAnalyticsConversations,
  useAnalyticsTasks,
  useAnalyticsModels,
  useAnalyticsSubscriptions,
  useAdminStats,
} from "@/hooks/use-admin";
import { AdminLayout } from "./layout";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
      <h2 className="text-sm font-semibold text-zinc-300 mb-4">{title}</h2>
      {children}
    </div>
  );
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

const MODEL_COLORS = ["#8b5cf6", "#3b82f6", "#22c55e", "#f59e0b", "#ef4444", "#06b6d4", "#ec4899"];

export function AdminAnalytics() {
  const { data: usersData, isLoading: usersLoading } = useAnalyticsUsers();
  const { data: convsData, isLoading: convsLoading } = useAnalyticsConversations();
  const { data: tasksData, isLoading: tasksLoading } = useAnalyticsTasks();
  const { data: modelsData, isLoading: modelsLoading } = useAnalyticsModels();
  const { data: subsData, isLoading: subsLoading } = useAnalyticsSubscriptions();
  const { data: stats } = useAdminStats();

  const userChartData = usersData?.map((r: { date: string; signups: string }) => ({
    date: formatDate(r.date),
    signups: Number(r.signups),
  })) ?? [];

  const convsChartData = convsData?.map((r: { date: string; count: string }) => ({
    date: formatDate(r.date),
    conversations: Number(r.count),
  })) ?? [];

  const tasksChartData = tasksData?.map((r: { date: string; count: string }) => ({
    date: formatDate(r.date),
    tasks: Number(r.count),
  })) ?? [];

  const modelChartData = modelsData?.map((r: { model: string; count: string }) => ({
    model: r.model === "openai" ? "GPT-4o" : r.model === "mistral" ? "Mistral" : r.model === "openai-large" ? "GPT-4o+" : r.model === "deepseek-r1" ? "DeepSeek R1" : r.model,
    count: Number(r.count),
  })) ?? [];

  const subsChartData = subsData?.map((r: { date: string; subscribers: string }) => ({
    date: formatDate(r.date),
    subscribers: Number(r.subscribers),
  })) ?? [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Analytics</h1>
          <p className="text-zinc-400 text-sm mt-1">Platform metrics and trends</p>
        </div>

        {/* KPI row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Users", value: stats?.totalUsers ?? 0, color: "violet" },
            { label: "Subscribers", value: stats?.subscribers ?? 0, color: "amber" },
            { label: "Messages", value: stats?.totalMessages ?? 0, color: "blue" },
            { label: "Tasks Run", value: stats?.tasksRun ?? 0, color: "green" },
          ].map(({ label, value }) => (
            <div key={label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <div className="text-2xl font-bold text-white">{Number(value).toLocaleString()}</div>
              <div className="text-xs text-zinc-500 mt-0.5">{label}</div>
            </div>
          ))}
        </div>

        {/* Charts row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="User Signups — Last 30 Days">
            {usersLoading ? (
              <div className="h-48 bg-zinc-800 rounded animate-pulse" />
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={userChartData}>
                  <defs>
                    <linearGradient id="userGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="date" tick={{ fill: "#71717a", fontSize: 10 }} />
                  <YAxis tick={{ fill: "#71717a", fontSize: 10 }} />
                  <Tooltip contentStyle={{ backgroundColor: "#18181b", border: "1px solid #3f3f46", borderRadius: 8, color: "#fafafa" }} />
                  <Area type="monotone" dataKey="signups" stroke="#8b5cf6" fill="url(#userGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </ChartCard>

          <ChartCard title="Conversations — Last 7 Days">
            {convsLoading ? (
              <div className="h-48 bg-zinc-800 rounded animate-pulse" />
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={convsChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="date" tick={{ fill: "#71717a", fontSize: 10 }} />
                  <YAxis tick={{ fill: "#71717a", fontSize: 10 }} />
                  <Tooltip contentStyle={{ backgroundColor: "#18181b", border: "1px solid #3f3f46", borderRadius: 8, color: "#fafafa" }} />
                  <Bar dataKey="conversations" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>

        {/* Charts row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="Scheduled Tasks — Last 14 Days">
            {tasksLoading ? (
              <div className="h-48 bg-zinc-800 rounded animate-pulse" />
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={tasksChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="date" tick={{ fill: "#71717a", fontSize: 10 }} />
                  <YAxis tick={{ fill: "#71717a", fontSize: 10 }} />
                  <Tooltip contentStyle={{ backgroundColor: "#18181b", border: "1px solid #3f3f46", borderRadius: 8, color: "#fafafa" }} />
                  <Line type="monotone" dataKey="tasks" stroke="#22c55e" strokeWidth={2} dot={{ fill: "#22c55e", r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </ChartCard>

          <ChartCard title="AI Model Usage (message volume)">
            {modelsLoading ? (
              <div className="h-48 bg-zinc-800 rounded animate-pulse" />
            ) : modelChartData.length === 0 ? (
              <div className="h-[200px] flex items-center justify-center text-zinc-500 text-sm">No model data yet</div>
            ) : (
              <div className="flex items-center gap-6">
                <ResponsiveContainer width="50%" height={200}>
                  <PieChart>
                    <Pie data={modelChartData} dataKey="count" nameKey="model" cx="50%" cy="50%" outerRadius={80}>
                      {modelChartData.map((_: unknown, i: number) => (
                        <Cell key={i} fill={MODEL_COLORS[i % MODEL_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: "#18181b", border: "1px solid #3f3f46", borderRadius: 8, color: "#fafafa" }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2">
                  {modelChartData.map((m: { model: string; count: number }, i: number) => (
                    <div key={m.model} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: MODEL_COLORS[i % MODEL_COLORS.length] }} />
                        <span className="text-zinc-400">{m.model}</span>
                      </div>
                      <span className="text-zinc-300 font-medium">{m.count.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </ChartCard>
        </div>

        {/* Charts row 3 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="Subscriber Growth">
            {subsLoading ? (
              <div className="h-48 bg-zinc-800 rounded animate-pulse" />
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={subsChartData}>
                  <defs>
                    <linearGradient id="subsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="date" tick={{ fill: "#71717a", fontSize: 10 }} />
                  <YAxis tick={{ fill: "#71717a", fontSize: 10 }} />
                  <Tooltip contentStyle={{ backgroundColor: "#18181b", border: "1px solid #3f3f46", borderRadius: 8, color: "#fafafa" }} />
                  <Area type="monotone" dataKey="subscribers" stroke="#f59e0b" fill="url(#subsGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </ChartCard>

          <ChartCard title="Subscription Conversion">
            <div className="h-[200px] flex items-center justify-center">
              <div className="text-center">
                <div className="text-4xl font-bold text-white">
                  {stats?.totalUsers
                    ? ((Number(stats.subscribers) / Number(stats.totalUsers)) * 100).toFixed(1)
                    : "0.0"}%
                </div>
                <div className="text-sm text-zinc-500 mt-1">paid conversion rate</div>
                <div className="mt-4 flex items-center gap-4 justify-center text-xs text-zinc-400">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    {stats?.subscribers ?? 0} paid
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-zinc-600" />
                    {(Number(stats?.totalUsers ?? 0) - Number(stats?.subscribers ?? 0))} free
                  </div>
                </div>
              </div>
            </div>
          </ChartCard>
        </div>
      </div>
    </AdminLayout>
  );
}
