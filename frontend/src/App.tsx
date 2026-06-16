import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuth } from "./hooks/useAuth";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import BoardPage from "./pages/BoardPage";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

function AppInner() {
  const { user, login, logout } = useAuth();
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);

  if (!user) {
    return <LoginPage onLogin={login} />;
  }

  if (currentProjectId) {
    return (
      <BoardPage
        projectId={currentProjectId}
        user={user}
        onBack={() => setCurrentProjectId(null)}
        onLogout={() => { logout(); setCurrentProjectId(null); }}
      />
    );
  }

  return (
    <DashboardPage
      user={user}
      onLogout={logout}
      onOpenProject={(id) => setCurrentProjectId(id)}
    />
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppInner />
    </QueryClientProvider>
  );
}
