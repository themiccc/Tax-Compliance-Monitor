import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/components/auth-context";
import { ProtectedRoute } from "@/components/protected-route";
import { Layout } from "@/components/layout";

import Login from "@/pages/login";
import Register from "@/pages/register";
import Dashboard from "@/pages/dashboard";
import NotFound from "@/pages/not-found";
import ComplianceList from "@/pages/compliance-list";
import ComplianceDetail from "@/pages/compliance-detail";
import ComplianceForm from "@/pages/compliance-form";
import AuditLog from "@/pages/audit-log";
import AiHealth from "@/pages/ai-health";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/">
        <Redirect to="/dashboard" />
      </Route>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      <Route path="/dashboard">
        <ProtectedLayout><Dashboard /></ProtectedLayout>
      </Route>
      <Route path="/compliance">
        <ProtectedLayout><ComplianceList /></ProtectedLayout>
      </Route>
      <Route path="/compliance/new">
        <ProtectedLayout><ComplianceForm /></ProtectedLayout>
      </Route>
      <Route path="/compliance/:id">
        <ProtectedLayout><ComplianceDetail /></ProtectedLayout>
      </Route>
      <Route path="/compliance/:id/edit">
        <ProtectedLayout><ComplianceForm /></ProtectedLayout>
      </Route>
      <Route path="/audit-log">
        <ProtectedLayout><AuditLog /></ProtectedLayout>
      </Route>
      <Route path="/ai-health">
        <ProtectedLayout><AiHealth /></ProtectedLayout>
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </AuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
