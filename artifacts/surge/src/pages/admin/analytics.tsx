import React from "react";
import {
  useAnalyticsUsers,
  useAnalyticsConversations,
  useAnalyticsTasks,
  useAnalyticsModels,
  useAnalyticsSubscriptions,
  useAnalyticsModelTime,
  useAnalyticsTopPrompts,
  useAnalyticsDau,
  useAdminStats,
} from "@/hooks/use-admin";
import { AdminLayout } from "./layout";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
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

function EmptyChart({ height = 200 }: { height?: number }) {
  return <div style={{ height }} className="bg-zinc-800/50 rounded animate-pulse" />;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

const MODEL_COLORS: Record<string, string> = {
  openai: "#8b5cf6",
  "openai-large": "#a78bfa",
  mistral: "#3b82f6",
  "deepseek-r1": "#22c55e",
  unknown: "#71717a",
};
const COLOR_POOL = ["#8b5cf6", "#3b82f6", "#22c55e", "#f59e0b", "#ef4444", "#06b6d4", "#ec4899"];

function modelLabel(m: string): string {
  const labels: Record<string, string> = {
    openai: "GPT-4o",
    "openai-large": "GPT-4o+",
    mistral: "Mistral",
    "deepseek-r1": "DeepSeek R1",
    unknown: "Unknown",
  };
  return labels[m] ?? m;
}

type ModelTimeRow = { date: string; model: string; count: string };
type TopPromptRow = { content: string; length: string; created_at: string };

export function AdminAnalytics() {
  const { data: usersData, isLoading: usersLoading } = useAnalyticsUsers();
  const { data: convsData, isLoading: convsLoading } = useAnalyticsConversations();
  const { data: tasksData, isLoading: tasksLoading } = useAnalyticsTasks();
  const { data: modelsData, isLoading: modelsLoading } = useAnalyticsModels();
  const { data: subsData, isLoading: subsLoading } = useAnalyticsSubscriptions();
  const { data: modelTimeData, isLoading: modelTimeLoading } = useAnalyticsModelTime();
  const { data: topPromptsData, isLoading: topPromptsLoading } = useAnalyticsTopPrompts();
  const { data: dauData, isLoading: dauLoading } = useAnalyticsDau();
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

  const modelPieData = modelsData?.map((r: { model: string; count: string }) => ({
    model: modelLabel(r.model),
    count: Number(r.count),
  })) ?? [];

  const subsChartData = subsData?.map((r: { date: string; subscribers: string }) => ({
    date: formatDate(r.date),
    subscribers: Number(r.subscribers),
  })) ?? [];

  const modelTimeRows: ModelTimeRow[] = modelTimeData ?? [];
  const allModels = Array.from(new Set(modelTimeRows.map((r) => r.model)));
  const modelTimeChartData = (() => {
    const byDate: Record<string, Record<string, number>> = {};
    for (const row of modelTimeRows) {
      const d = formatDate(row.date);
      byDate[d] = byDate[d] ?? {};
      byDate[d][row.model] = Number(row.count);
    }
    return Object.entries(byDate).map(([date, models]) => ({ date, ...models }));
  })();

  const topPrompts: TopPromptRow[] = topPromptsData ?? [];

  const dauChartData = (dauData ?? []).map((r: { date: string; dau: string }) => ({
    date: formatDate(r.date),
    dau: Number(r.dau),
  }));

  const TOOLTIP_STYLE = {
    backgroundColor: "#18181b",
    border: "1px solid #3f3f46",
    borderRadius: 8,
    color: "#fafafa",
    fontSize: 12,
  };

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
            { label: "Total Users", value: stats?.totalUsers ?? 0 },
            { label: "Subscribers", value: stats?.subscribers ?? 0 },
            { label: "Messages Sent", value: stats?.totalMessages ?? 0 },
            { label: "Tasks Run", value: stats?.tasksRun ?? 0 },
          ].map(({ label, value }) => (
            <div key={label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <div className="text-2xl font-bold text-white">{Number(value).toLocaleString()}</div>
              <div className="text-xs text-zinc-500 mt-0.5">{label}</div>
            </div>
          ))}
        </div>

        {/* Row 1: Signups + Conversations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="User Signups — Last 30 Days">
            {usersLoading ? <EmptyChart /> : (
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
                  <YAxis tick={{ fill: "#71717a", fontSize: 10 }} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Area type="monotone" dataKey="signups" stroke="#8b5cf6" fill="url(#userGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </ChartCard>

          <ChartCard title="Conversation Volume — Last 7 Days">
            {convsLoading ? <EmptyChart /> : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={convsChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="date" tick={{ fill: "#71717a", fontSize: 10 }} />
                  <YAxis tick={{ fill: "#71717a", fontSize: 10 }} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="conversations" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>

        {/* DAU Chart — last 30 days */}
        <ChartCard title="Daily Active Users (DAU) — Last 30 Days">
          {dauLoading ? <EmptyChart height={220} /> : dauChartData.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-zinc-500 text-sm">
              No activity data yet — users must log in to appear here
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={dauChartData}>
                <defs>
                  <linearGradient id="dauGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="date" tick={{ fill: "#71717a", fontSize: 10 }} />
                <YAxis tick={{ fill: "#71717a", fontSize: 10 }} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area type="monotone" dataKey="dau" name="DAU" stroke="#22c55e" fill="url(#dauGrad)" strokeWidth={2} dot={{ r: 3, fill: "#22c55e" }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Row 2: Model usage STACKED BARS over time (key requirement) */}
        <ChartCard title="Conversation Volume by AI Model — Last 14 Days (stacked)">
          {modelTimeLoading ? <EmptyChart height={240} /> : modelTimeChartData.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-zinc-500 text-sm">
              No message data yet — start chatting to see model usage over time
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={modelTimeChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="date" tick={{ fill: "#71717a", fontSize: 10 }} />
                <YAxis tick={{ fill: "#71717a", fontSize: 10 }} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend
                  wrapperStyle={{ fontSize: 11, color: "#71717a" }}
                  formatter={(v: string) => modelLabel(v)}
                />
                {allModels.map((model, i) => (
                  <Bar
                    key={model}
                    dataKey={model}
                    name={model}
                    stackId="models"
                    fill={MODEL_COLORS[model] ?? COLOR_POOL[i % COLOR_POOL.length]}
                    radius={i === allModels.length - 1 ? [4, 4, 0, 0] : undefined}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Row 3: Tasks + Model totals bar */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="Scheduled Tasks — Last 14 Days">
            {tasksLoading ? <EmptyChart /> : (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={tasksChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="date" tick={{ fill: "#71717a", fontSize: 10 }} />
                  <YAxis tick={{ fill: "#71717a", fontSize: 10 }} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Line type="monotone" dataKey="tasks" stroke="#22c55e" strokeWidth={2} dot={{ fill: "#22c55e", r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </ChartCard>

          <ChartCard title="Total Messages by Model (all time)">
            {modelsLoading ? <EmptyChart /> : modelPieData.length === 0 ? (
              <div className="h-[200px] flex items-center justify-center text-zinc-500 text-sm">No data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={modelPieData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" horizontal={false} />
                  <XAxis type="number" tick={{ fill: "#71717a", fontSize: 10 }} />
                  <YAxis dataKey="model" type="category" tick={{ fill: "#71717a", fontSize: 10 }} width={70} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {modelPieData.map((_: unknown, i: number) => (
                      <React.Fragment key={i}>
                        <rect fill={COLOR_POOL[i % COLOR_POOL.length]} />
                      </React.Fragment>
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>

        {/* Row 4: Subscriber Growth + Conversion */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="Subscriber Growth">
            {subsLoading ? <EmptyChart /> : (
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
                  <YAxis tick={{ fill: "#71717a", fontSize: 10 }} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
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

        {/* Row 5: Top Prompts by Length */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-zinc-300 mb-4">Top 10 Longest User Prompts</h2>
          {topPromptsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-8 bg-zinc-800/50 rounded animate-pulse" />
              ))}
            </div>
          ) : topPrompts.length === 0 ? (
            <div className="text-zinc-500 text-sm py-8 text-center">No messages yet</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-zinc-800">
                  <tr>
                    <th className="text-left py-2 px-3 text-zinc-500 font-medium w-16">Length</th>
                    <th className="text-left py-2 px-3 text-zinc-500 font-medium">Prompt Preview</th>
                    <th className="text-left py-2 px-3 text-zinc-500 font-medium w-28">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {topPrompts.map((row, i) => (
                    <tr key={i} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors">
                      <td className="py-2.5 px-3">
                        <span className="text-violet-400 font-medium">{Number(row.length).toLocaleString()} ch</span>
                      </td>
                      <td className="py-2.5 px-3 text-zinc-300 max-w-0">
                        <p className="truncate">{row.content}</p>
                      </td>
                      <td className="py-2.5 px-3 text-zinc-500">
                        {new Date(row.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
