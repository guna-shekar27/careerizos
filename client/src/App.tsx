import React, { Suspense, lazy } from "react";
import { Route, Switch } from "wouter";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ErrorBoundary from "@/components/ErrorBoundary";
import { CareerOSProvider, useCareerOS } from "@/contexts/CareerOSContext";
import { TeamlyProvider } from "@/modules/teamly/context/TeamlyContext";
import { AppShell } from "@/components/AppShell";
import DashboardPage from "@/pages/DashboardPage";
import NotFound from "@/pages/NotFound";
import { Loader2 } from "lucide-react";

const DiscoverPage = lazy(() => import("@/pages/DiscoverPage"));
const RoadmapPage = lazy(() => import("@/pages/RoadmapPage"));
const LearnPage = lazy(() => import("@/pages/LearnPage"));
const StudioPage = lazy(() => import("@/pages/StudioPage"));
const OpportunitiesPage = lazy(() => import("@/pages/OpportunitiesPage"));
const IdentityPage = lazy(() => import("@/pages/IdentityPage"));
const InternshipsPage = lazy(() => import("@/pages/InternshipsPage"));
const AgentPage = lazy(() => import("@/pages/AgentPage"));
const InterviewPage = lazy(() => import("@/pages/InterviewPage"));
const AccountsPage = lazy(() => import("@/pages/AccountsPage"));
const NotificationsPage = lazy(() => import("@/pages/NotificationsPage"));
const VaultPage = lazy(() => import("@/pages/VaultPage"));
const SettingsPage = lazy(() => import("@/pages/SettingsPage"));

// Teamly Collaborative Execution Modules
const TeamlyOverviewPage = lazy(() => import("@/modules/teamly/pages/TeamlyOverviewPage"));
const CollaborationProfilePage = lazy(() => import("@/modules/teamly/pages/CollaborationProfilePage"));
const DiscoverPeoplePage = lazy(() => import("@/modules/teamly/pages/DiscoverPeoplePage"));
const FindTeamPage = lazy(() => import("@/modules/teamly/pages/FindTeamPage"));
const MyTeamsPage = lazy(() => import("@/modules/teamly/pages/MyTeamsPage"));
const ProjectWorkspacePage = lazy(() => import("@/modules/teamly/pages/ProjectWorkspacePage"));
const HackathonTeamsPage = lazy(() => import("@/modules/teamly/pages/HackathonTeamsPage"));
const CollaborativeLearningPage = lazy(() => import("@/modules/teamly/pages/CollaborativeLearningPage"));
const TeamMessagesPage = lazy(() => import("@/modules/teamly/pages/TeamMessagesPage"));
const ContributionsPage = lazy(() => import("@/modules/teamly/pages/ContributionsPage"));
const TeamAIAgentPage = lazy(() => import("@/modules/teamly/pages/TeamAIAgentPage"));

function PageLoader() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center gap-2 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin text-primary" />
      Loading module...
    </div>
  );
}

function CareerOSRoutes() {
  const { activeAccount } = useCareerOS();
  return (
    <AppShell>
      <div key={activeAccount.id}>
        <Suspense fallback={<PageLoader />}>
          <Switch>
          <Route path="/" component={DashboardPage} />
          <Route path="/discover" component={DiscoverPage} />
          <Route path="/roadmap" component={RoadmapPage} />
          <Route path="/learn" component={LearnPage} />
          <Route path="/studio" component={StudioPage} />
          <Route path="/opportunities" component={OpportunitiesPage} />
          <Route path="/identity" component={IdentityPage} />
          <Route path="/internships" component={InternshipsPage} />
          <Route path="/agent" component={AgentPage} />
          <Route path="/interview" component={InterviewPage} />
          <Route path="/accounts" component={AccountsPage} />
          <Route path="/notifications" component={NotificationsPage} />
          <Route path="/vault" component={VaultPage} />
          <Route path="/settings" component={SettingsPage} />
          <Route path="/teamly" component={TeamlyOverviewPage} />
          <Route path="/teamly/profile" component={CollaborationProfilePage} />
          <Route path="/teamly/discover" component={DiscoverPeoplePage} />
          <Route path="/teamly/find-team" component={FindTeamPage} />
          <Route path="/teamly/teams" component={MyTeamsPage} />
          <Route path="/teamly/workspace" component={ProjectWorkspacePage} />
          <Route path="/teamly/workspace/:projectId" component={ProjectWorkspacePage} />
          <Route path="/teamly/hackathons" component={HackathonTeamsPage} />
          <Route path="/teamly/learning" component={CollaborativeLearningPage} />
          <Route path="/teamly/messages" component={TeamMessagesPage} />
          <Route path="/teamly/contributions" component={ContributionsPage} />
          <Route path="/teamly/agent" component={TeamAIAgentPage} />
          <Route path="/404" component={NotFound} />
          <Route component={NotFound} />
          </Switch>
        </Suspense>
      </div>
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TooltipProvider>
        <CareerOSProvider>
          <TeamlyProvider>
            <Toaster position="bottom-right" richColors />
            <CareerOSRoutes />
          </TeamlyProvider>
        </CareerOSProvider>
      </TooltipProvider>
    </ErrorBoundary>
  );
}
