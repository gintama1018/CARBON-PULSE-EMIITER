import { useEffect } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";
import { Layout } from "@/components/layout";
import NotFound from "@/pages/not-found";
import { setUserId } from "@workspace/api-client-react";

import AuthPage from "@/pages/auth";
import DashboardPage from "@/pages/dashboard";
import LogPage from "@/pages/log";
import InsightsPage from "@/pages/insights";
import GoalsPage from "@/pages/goals";
import CommunityPage from "@/pages/community";
import SettingsPage from "@/pages/settings";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component }: { component: () => import("react").ReactElement | null }) {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;
  if (!user) return <AuthPage />;

  return <Component />;
}

function UserIdSync() {
  const { user } = useAuth();

  useEffect(() => {
    setUserId(user?.id ?? null);
  }, [user]);

  return null;
}

function AppRouter() {
  return (
    <Layout>
      <Switch>
        <Route path="/auth" component={AuthPage} />
        <Route path="/">
          <ProtectedRoute component={DashboardPage} />
        </Route>
        <Route path="/log">
          <ProtectedRoute component={LogPage} />
        </Route>
        <Route path="/insights">
          <ProtectedRoute component={InsightsPage} />
        </Route>
        <Route path="/goals">
          <ProtectedRoute component={GoalsPage} />
        </Route>
        <Route path="/community">
          <ProtectedRoute component={CommunityPage} />
        </Route>
        <Route path="/settings">
          <ProtectedRoute component={SettingsPage} />
        </Route>
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  // Force dark mode globally
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <UserIdSync />
            <AppRouter />
          </WouterRouter>
        </AuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
