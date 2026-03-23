import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

async function adminFetch(path: string, opts?: RequestInit) {
  const res = await fetch(`/api/admin${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? "Request failed");
  }
  return res.json();
}

export function useAdminRole() {
  return useQuery({
    queryKey: ["admin-role"],
    queryFn: () => adminFetch("/me"),
    retry: false,
  });
}

export function useAdminStats() {
  return useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => adminFetch("/stats"),
    refetchInterval: 30000,
  });
}

export function useAdminUsers(page: number, search: string) {
  return useQuery({
    queryKey: ["admin-users", page, search],
    queryFn: () => adminFetch(`/users?page=${page}&search=${encodeURIComponent(search)}`),
  });
}

export function useAdminUser(id: number) {
  return useQuery({
    queryKey: ["admin-user", id],
    queryFn: () => adminFetch(`/users/${id}`),
    enabled: id > 0,
  });
}

export function useSetUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }: { userId: number; role: string }) =>
      adminFetch(`/users/${userId}/role`, { method: "POST", body: JSON.stringify({ role }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });
}

export function useBanUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, banned }: { userId: number; banned: boolean }) =>
      adminFetch(`/users/${userId}/ban`, { method: "POST", body: JSON.stringify({ banned }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });
}

export function useAdminPages() {
  return useQuery({
    queryKey: ["admin-pages"],
    queryFn: () => adminFetch("/pages"),
  });
}

export function useAdminPage(id: number) {
  return useQuery({
    queryKey: ["admin-page", id],
    queryFn: () => adminFetch(`/pages/${id}`),
    enabled: id > 0,
  });
}

export function useAdminPageVersions(id: number) {
  return useQuery({
    queryKey: ["admin-page-versions", id],
    queryFn: () => adminFetch(`/pages/${id}/versions`),
    enabled: id > 0,
  });
}

export function useSaveDraft() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ pageId, components }: { pageId: number; components: ComponentDef[] }) =>
      adminFetch(`/pages/${pageId}/draft`, { method: "POST", body: JSON.stringify({ components }) }),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ["admin-page", v.pageId] }),
  });
}

export function usePublishPage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ pageId, components, scheduledAt }: { pageId: number; components: ComponentDef[]; scheduledAt?: string }) =>
      adminFetch(`/pages/${pageId}/publish`, { method: "POST", body: JSON.stringify({ components, scheduledAt }) }),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ["admin-page", v.pageId] });
      qc.invalidateQueries({ queryKey: ["admin-pages"] });
    },
  });
}

export function useRollbackVersion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ pageId, versionId }: { pageId: number; versionId: number }) =>
      adminFetch(`/pages/${pageId}/rollback/${versionId}`, { method: "POST" }),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ["admin-page", v.pageId] }),
  });
}

export function useDesignSettings() {
  return useQuery({
    queryKey: ["admin-design"],
    queryFn: () => adminFetch("/settings/design"),
  });
}

export function useSaveDesignSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (settings: Record<string, string>) =>
      adminFetch("/settings/design", { method: "POST", body: JSON.stringify(settings) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-design"] }),
  });
}

export function useAnnouncements() {
  return useQuery({
    queryKey: ["admin-announcements"],
    queryFn: () => adminFetch("/announcements"),
  });
}

export function useCreateAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      adminFetch("/announcements", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-announcements"] }),
  });
}

export function useUpdateAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: number } & Record<string, unknown>) =>
      adminFetch(`/announcements/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-announcements"] }),
  });
}

export function useDeleteAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      adminFetch(`/announcements/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-announcements"] }),
  });
}

export function useModerationFlags(page: number) {
  return useQuery({
    queryKey: ["admin-flags", page],
    queryFn: () => adminFetch(`/moderation/flags?page=${page}`),
  });
}

export function useModerationAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ flagId, action }: { flagId: number; action: string }) =>
      adminFetch(`/moderation/flags/${flagId}/action`, { method: "POST", body: JSON.stringify({ action }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-flags"] }),
  });
}

export function useAnalyticsUsers() {
  return useQuery({
    queryKey: ["admin-analytics-users"],
    queryFn: () => adminFetch("/analytics/users"),
  });
}

export function useAnalyticsConversations() {
  return useQuery({
    queryKey: ["admin-analytics-conversations"],
    queryFn: () => adminFetch("/analytics/conversations"),
  });
}

export function useAnalyticsTasks() {
  return useQuery({
    queryKey: ["admin-analytics-tasks"],
    queryFn: () => adminFetch("/analytics/tasks"),
  });
}

export function useAnalyticsModels() {
  return useQuery({
    queryKey: ["admin-analytics-models"],
    queryFn: () => adminFetch("/analytics/models"),
  });
}

export function useAnalyticsSubscriptions() {
  return useQuery({
    queryKey: ["admin-analytics-subscriptions"],
    queryFn: () => adminFetch("/analytics/subscriptions"),
  });
}

export function useAnalyticsModelTime() {
  return useQuery({
    queryKey: ["admin-analytics-model-time"],
    queryFn: () => adminFetch("/analytics/model-time"),
  });
}

export function useAnalyticsTopPrompts() {
  return useQuery({
    queryKey: ["admin-analytics-top-prompts"],
    queryFn: () => adminFetch("/analytics/top-prompts"),
  });
}

export function useAnalyticsDau() {
  return useQuery({
    queryKey: ["admin-analytics-dau"],
    queryFn: () => adminFetch("/analytics/dau"),
  });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, ...data }: { userId: number } & Record<string, unknown>) =>
      adminFetch(`/users/${userId}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      qc.invalidateQueries({ queryKey: ["admin-user"] });
    },
  });
}

export type ComponentDef = {
  id: string;
  componentType: string;
  sortOrder: number;
  propsJson: Record<string, unknown>;
};
