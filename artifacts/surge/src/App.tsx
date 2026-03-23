import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { AppContextProvider } from "@/hooks/use-app-context";
import { useEffect, useState } from "react";
import { X } from "lucide-react";

// Pages
import { AuthPage } from "@/pages/auth";
import { ChatPage } from "@/pages/chat";
import { VoicePage } from "@/pages/voice";
import { ImaginePage } from "@/pages/imagine";
import { TasksPage } from "@/pages/tasks";
import { SearchPage } from "@/pages/search";
import NotFound from "@/pages/not-found";

// Admin Pages
import { AdminDashboard } from "@/pages/admin/dashboard";
import { AdminUsers } from "@/pages/admin/users";
import { AdminPages } from "@/pages/admin/pages";
import { PageEditor } from "@/pages/admin/editor";
import { AdminDesign } from "@/pages/admin/design";
import { AdminAnnouncements } from "@/pages/admin/announcements";
import { AdminModeration } from "@/pages/admin/moderation";
import { AdminAnalytics } from "@/pages/admin/analytics";

// Public/Preview Pages
import { PreviewPage } from "@/pages/preview-page";
import { PublicPage } from "@/pages/public-page";

const queryClient = new QueryClient();

interface ProtectedRouteProps {
  component: React.ComponentType;
}

function ProtectedRoute({ component: Component }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();

  if (isLoading) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;

  return <Component />;
}

const BANNER_COLORS: Record<string, string> = {
  info: "bg-blue-900/80 border-blue-700 text-blue-100",
  warning: "bg-amber-900/80 border-amber-700 text-amber-100",
  error: "bg-red-900/80 border-red-700 text-red-100",
  success: "bg-green-900/80 border-green-700 text-green-100",
};

function AnnouncementBanner() {
  const [dismissed, setDismissed] = useState<Set<number>>(new Set());
  const { data: announcements } = useQuery<Array<{
    id: number; title: string; body: string; type: string;
  }>>({
    queryKey: ["active-announcements"],
    queryFn: async () => {
      const res = await fetch("/api/announcements/active");
      return res.ok ? res.json() : [];
    },
    refetchInterval: 5 * 60 * 1000,
    staleTime: 60_000,
  });

  const visible = announcements?.filter((a) => !dismissed.has(a.id)) ?? [];
  if (visible.length === 0) return null;

  return (
    <div className="fixed top-0 inset-x-0 z-50 flex flex-col gap-1 pointer-events-none">
      {visible.map((ann) => (
        <div
          key={ann.id}
          className={`pointer-events-auto flex items-start gap-3 px-4 py-2.5 border-b text-sm ${BANNER_COLORS[ann.type] ?? BANNER_COLORS.info}`}
        >
          <div className="flex-1 min-w-0">
            {ann.title && <span className="font-semibold mr-1.5">{ann.title}:</span>}
            <span>{ann.body}</span>
          </div>
          <button
            onClick={() => setDismissed((prev) => new Set([...prev, ann.id]))}
            className="shrink-0 opacity-70 hover:opacity-100 transition-opacity mt-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function SiteThemeApplier() {
  const { data: settings } = useQuery<Record<string, string>>({
    queryKey: ["site-settings"],
    queryFn: async () => {
      const res = await fetch("/api/site-settings");
      return res.ok ? res.json() : {};
    },
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!settings) return;
    const root = document.documentElement;
    const map: Record<string, string> = {
      "color.primary": "--color-primary",
      "color.background": "--color-background",
      "color.surface": "--color-surface",
      "color.border": "--color-border",
      "color.text.primary": "--color-text-primary",
      "color.text.secondary": "--color-text-secondary",
    };
    for (const [key, cssVar] of Object.entries(map)) {
      if (settings[key]) {
        root.style.setProperty(cssVar, settings[key]);
      }
    }
    if (settings["font.body"]) {
      root.style.setProperty("--font-body", settings["font.body"]);
      document.body.style.fontFamily = settings["font.body"] + ", ui-sans-serif, system-ui, sans-serif";
    }
    if (settings["font.heading"]) {
      root.style.setProperty("--font-heading", settings["font.heading"]);
      const style = document.getElementById("__surge-heading-font") ?? (() => {
        const s = document.createElement("style");
        s.id = "__surge-heading-font";
        document.head.appendChild(s);
        return s;
      })();
      style.textContent = `h1,h2,h3,h4,h5,h6,[class*="font-bold"],[class*="font-semibold"] { font-family: "${settings["font.heading"]}", ui-serif, Georgia, serif !important; }`;
    }
    if (settings["button.radius"]) {
      const radii: Record<string, string> = { none: "0px", small: "4px", medium: "8px", large: "12px", full: "9999px" };
      root.style.setProperty("--radius", radii[settings["button.radius"]] ?? "8px");
    }
  }, [settings]);

  return null;
}

function AppRoutes() {
  const { user, isLoading } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={user && !isLoading ? <Navigate to="/chat" replace /> : <AuthPage />}
      />

      <Route path="/chat" element={<ProtectedRoute component={ChatPage} />} />
      <Route path="/chat/:id" element={<ProtectedRoute component={ChatPage} />} />
      <Route path="/voice" element={<ProtectedRoute component={VoicePage} />} />
      <Route path="/imagine" element={<ProtectedRoute component={ImaginePage} />} />
      <Route path="/tasks" element={<ProtectedRoute component={TasksPage} />} />
      <Route path="/search" element={<ProtectedRoute component={SearchPage} />} />

      {/* Admin routes — AdminLayout handles role-based access */}
      <Route path="/admin" element={<ProtectedRoute component={AdminDashboard} />} />
      <Route path="/admin/users" element={<ProtectedRoute component={AdminUsers} />} />
      <Route path="/admin/pages" element={<ProtectedRoute component={AdminPages} />} />
      <Route path="/admin/editor/:id" element={<ProtectedRoute component={PageEditor} />} />
      <Route path="/admin/pages/:id/edit" element={<ProtectedRoute component={PageEditor} />} />
      <Route path="/admin/design" element={<ProtectedRoute component={AdminDesign} />} />
      <Route path="/admin/announcements" element={<ProtectedRoute component={AdminAnnouncements} />} />
      <Route path="/admin/moderation" element={<ProtectedRoute component={AdminModeration} />} />
      <Route path="/admin/analytics" element={<ProtectedRoute component={AdminAnalytics} />} />

      {/* Public marketing pages rendered from page builder */}
      <Route path="/p/:slug" element={<PublicPage />} />
      {/* Draft preview for editor iframe */}
      <Route path="/preview/:id" element={<ProtectedRoute component={PreviewPage} />} />

      <Route path="/" element={<Navigate to="/chat" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

function App() {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <BrowserRouter basename={base}>
          <SiteThemeApplier />
          <AnnouncementBanner />
          <AuthProvider>
            <AppContextProvider>
              <AppRoutes />
            </AppContextProvider>
          </AuthProvider>
        </BrowserRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
