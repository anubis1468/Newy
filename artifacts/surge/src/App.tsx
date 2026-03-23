import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { AppContextProvider } from "@/hooks/use-app-context";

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
      <Route path="/admin/design" element={<ProtectedRoute component={AdminDesign} />} />
      <Route path="/admin/announcements" element={<ProtectedRoute component={AdminAnnouncements} />} />
      <Route path="/admin/moderation" element={<ProtectedRoute component={AdminModeration} />} />
      <Route path="/admin/analytics" element={<ProtectedRoute component={AdminAnalytics} />} />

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
