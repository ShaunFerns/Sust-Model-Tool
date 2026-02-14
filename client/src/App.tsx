import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { SustainabilityProvider } from "@/lib/store";

// Pages
import AssumptionsPage from "@/pages/Assumptions";
import BaselinePage from "@/pages/Baseline";
import DashboardPage from "@/pages/Dashboard";
import ScenariosPage from "@/pages/Scenarios";
import ComparePage from "@/pages/Compare";
import ExportPage from "@/pages/Export";

function Router() {
  return (
    <Switch>
      <Route path="/" component={DashboardPage} />
      <Route path="/assumptions" component={AssumptionsPage} />
      <Route path="/baseline" component={BaselinePage} />
      <Route path="/scenarios" component={ScenariosPage} />
      <Route path="/compare" component={ComparePage} />
      <Route path="/export" component={ExportPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SustainabilityProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </SustainabilityProvider>
    </QueryClientProvider>
  );
}

export default App;
