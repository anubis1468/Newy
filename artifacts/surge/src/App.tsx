import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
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
import NotFound from "@/pages/not-found";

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
  if (!user) return <Redirect to="/login" />;

  return <Component />;
}

function Router() {
  const { user, isLoading } = useAuth();

  return (
    <Switch>
      <Route path="/login">
        {user && !isLoading ? <Redirect to="/chat" /> : <AuthPage />}
      </Route>

      <Route path="/chat" component={() => <ProtectedRoute component={ChatPage} />} />
      <Route path="/chat/:id" component={() => <ProtectedRoute component={ChatPage} />} />
      <Route path="/voice" component={() => <ProtectedRoute component={VoicePage} />} />
      <Route path="/imagine" component={() => <ProtectedRoute component={ImaginePage} />} />
      <Route path="/tasks" component={() => <ProtectedRoute component={TasksPage} />} />

      <Route path="/">
        <Redirect to="/chat" />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <AppContextProvider>
              <Router />
            </AppContextProvider>
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
