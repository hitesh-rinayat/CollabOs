import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, ProtectedRoute } from './lib/auth';
import { Button, Card, ToastProvider } from './components/ui';
import { PublicLayout, WorkspaceShell } from './components/layout/AppShell';

import { LandingPage } from './pages/public/LandingPage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { ExploreCreatorsPage } from './pages/public/ExploreCreatorsPage';
import { ExploreCampaignsPage } from './pages/public/ExploreCampaignsPage';
import { ForBrandsPage, ForCreatorsPage } from './pages/public/BenefitPages';
import { LoginPage, RegisterPage } from './pages/public/AuthPages';

import { BrandOverviewPage } from './pages/brand/BrandOverviewPage';
import { BrandCampaignFormPage } from './pages/brand/BrandCampaignFormPage';
import { BrandCampaignDetailPage, BrandCampaignsPage } from './pages/brand/BrandCampaignsAndDetail';
import {
  BrandApplicationsPage,
  BrandCollaborationsPage,
  BrandCreatorDetailPage,
  BrandCreatorsPage,
  BrandMessagesPage,
  BrandShortlistPage,
} from './pages/brand/BrandDiscoveryAndOps';

import { CreatorOverviewPage } from './pages/creator/CreatorOverviewPage';
import {
  CreatorApplicationsPage,
  CreatorCampaignDetailPage,
  CreatorCampaignsPage,
  CreatorCollaborationsPage,
  CreatorInvitationsPage,
  CreatorPortfolioPage,
} from './pages/creator/CreatorMarketplacePages';

import { CollaborationWorkspacePage } from './pages/shared/CollaborationWorkspacePage';
import { BrandAnalyticsPage, CreatorAnalyticsPage, PaymentsOverviewPage } from './pages/shared/AnalyticsAndPaymentsPages';
import { BrandAiAssistantPage, CreatorStudioPage, CreatorVideoAnalyzerPage } from './pages/shared/AiPages';
import { NotificationsPage, SettingsPage } from './pages/shared/NotificationsAndSettingsPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: 1,
    },
  },
});

function NotFoundPage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-16">
      <Card className="text-center space-y-4 p-8">
        <h1 className="text-2xl font-extrabold">Page not found</h1>
        <p className="text-sm text-muted">The page you requested does not exist.</p>
        <Link to="/">
          <Button>Return Home</Button>
        </Link>
      </Card>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<PublicLayout><LandingPage /></PublicLayout>} />
      <Route path="/how-it-works" element={<PublicLayout><HowItWorksPage /></PublicLayout>} />
      <Route path="/explore/creators" element={<PublicLayout><ExploreCreatorsPage /></PublicLayout>} />
      <Route path="/explore/campaigns" element={<PublicLayout><ExploreCampaignsPage /></PublicLayout>} />
      <Route path="/for-brands" element={<PublicLayout><ForBrandsPage /></PublicLayout>} />
      <Route path="/for-creators" element={<PublicLayout><ForCreatorsPage /></PublicLayout>} />
      <Route path="/login" element={<PublicLayout><LoginPage /></PublicLayout>} />
      <Route path="/register" element={<PublicLayout><RegisterPage /></PublicLayout>} />

      {/* Brand Protected Routes */}
      <Route
        path="/brand/*"
        element={
          <ProtectedRoute role="brand">
            <WorkspaceShell>
              <Routes>
                <Route path="/" element={<Navigate replace to="/brand/overview" />} />
                <Route path="overview" element={<BrandOverviewPage />} />
                <Route path="creators" element={<BrandCreatorsPage />} />
                <Route path="creators/:id" element={<BrandCreatorDetailPage />} />
                <Route path="campaigns" element={<BrandCampaignsPage />} />
                <Route path="campaigns/new" element={<BrandCampaignFormPage />} />
                <Route path="campaigns/:id" element={<BrandCampaignDetailPage />} />
                <Route path="campaigns/:id/edit" element={<BrandCampaignFormPage />} />
                <Route path="applications" element={<BrandApplicationsPage />} />
                <Route path="collaborations" element={<BrandCollaborationsPage />} />
                <Route path="collaborations/:id" element={<CollaborationWorkspacePage />} />
                <Route path="messages" element={<BrandMessagesPage />} />
                <Route path="analytics" element={<BrandAnalyticsPage />} />
                <Route path="payments" element={<PaymentsOverviewPage role="brand" />} />
                <Route path="ai-assistant" element={<BrandAiAssistantPage />} />
                <Route path="shortlist" element={<BrandShortlistPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </WorkspaceShell>
          </ProtectedRoute>
        }
      />

      {/* Creator Protected Routes */}
      <Route
        path="/creator/*"
        element={
          <ProtectedRoute role="creator">
            <WorkspaceShell>
              <Routes>
                <Route path="/" element={<Navigate replace to="/creator/overview" />} />
                <Route path="overview" element={<CreatorOverviewPage />} />
                <Route path="campaigns" element={<CreatorCampaignsPage />} />
                <Route path="campaigns/:id" element={<CreatorCampaignDetailPage />} />
                <Route path="applications" element={<CreatorApplicationsPage />} />
                <Route path="invitations" element={<CreatorInvitationsPage />} />
                <Route path="collaborations" element={<CreatorCollaborationsPage />} />
                <Route path="collaborations/:id" element={<CollaborationWorkspacePage />} />
                <Route path="submissions" element={<CreatorCollaborationsPage />} />
                <Route path="earnings" element={<PaymentsOverviewPage role="creator" />} />
                <Route path="analytics" element={<CreatorAnalyticsPage />} />
                <Route path="studio" element={<CreatorStudioPage />} />
                <Route path="video-analyzer" element={<CreatorVideoAnalyzerPage />} />
                <Route path="portfolio" element={<CreatorPortfolioPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </WorkspaceShell>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<PublicLayout><NotFoundPage /></PublicLayout>} />
    </Routes>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
export default App;
