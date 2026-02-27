import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import Layout from "@/components/Layout";
import Index from "./pages/Index";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import CreateProject from "./pages/CreateProject";
import Auth from "./pages/Auth";
import Profile from "./pages/Profile";
import Messages from "./pages/Messages";
import MyProjects from "./pages/MyProjects";
import MyBids from "./pages/MyBids";
import EditProfile from "./pages/EditProfile";
import ProviderProfile from "./pages/ProviderProfile";
import Notifications from "./pages/Notifications";
import AdminDashboard from "./pages/AdminDashboard";
import CommunityFeed from "./pages/CommunityFeed";
import Onboarding from "./pages/Onboarding";
import InstallApp from "./pages/InstallApp";
import ContractView from "./pages/ContractView";
import Disputes from "./pages/Disputes";
import Portfolio from "./pages/Portfolio";
import ProjectMap from "./pages/ProjectMap";
import UserDashboard from "./pages/UserDashboard";
import Subscriptions from "./pages/Subscriptions";
import Discover from "./pages/Discover";
import Jobs from "./pages/Jobs";
import JobDetail from "./pages/JobDetail";
import CreateJob from "./pages/CreateJob";
import CompleteProfile from "./pages/CompleteProfile";
import NotFound from "./pages/NotFound";
import { usePushNotifications } from "@/hooks/usePushNotifications";

const queryClient = new QueryClient();

const isMobileDevice = () => {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
};

const ProfileCompletionGuard = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const { user, profile, loading } = useAuth();

  if (loading) return null;

  const skipPaths = ["/auth", "/onboarding", "/complete-profile"];
  if (skipPaths.includes(location.pathname)) return <>{children}</>;

  // If user is logged in but has no phone, redirect to complete profile
  if (user && profile && !profile.phone) {
    return <Navigate to="/complete-profile" replace />;
  }

  return <>{children}</>;
};

const OnboardingGuard = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const isOnboarded = localStorage.getItem("tamno_onboarded") === "true";
  const isMobile = isMobileDevice();

  // Initialize push notifications on native platforms
  usePushNotifications();

  if (isMobile && !isOnboarded && location.pathname !== "/onboarding" && location.pathname !== "/auth" && location.pathname !== "/complete-profile") {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <ProfileCompletionGuard>
            <OnboardingGuard>
              <Routes>
                <Route path="/onboarding" element={<Onboarding />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/complete-profile" element={<CompleteProfile />} />
              <Route
              path="*"
              element={
                <Layout>
                  <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/projects" element={<Projects />} />
                    <Route path="/project/:id" element={<ProjectDetail />} />
                    <Route path="/create-project" element={<CreateProject />} />
                    <Route path="/messages" element={<Messages />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/my-projects" element={<MyProjects />} />
                    <Route path="/my-bids" element={<MyBids />} />
                    <Route path="/edit-profile" element={<EditProfile />} />
                    <Route path="/user/:userId" element={<ProviderProfile />} />
                    <Route path="/notifications" element={<Notifications />} />
                    <Route path="/admin" element={<AdminDashboard />} />
                    <Route path="/community" element={<CommunityFeed />} />
                    <Route path="/install" element={<InstallApp />} />
                    <Route path="/contract/:id" element={<ContractView />} />
                    <Route path="/disputes" element={<Disputes />} />
                    <Route path="/disputes/new" element={<Disputes />} />
                    <Route path="/portfolio/:userId" element={<Portfolio />} />
                    <Route path="/map" element={<ProjectMap />} />
                    <Route path="/dashboard" element={<UserDashboard />} />
                    <Route path="/subscriptions" element={<Subscriptions />} />
                    <Route path="/discover" element={<Discover />} />
                    <Route path="/jobs" element={<Jobs />} />
                    <Route path="/job/:id" element={<JobDetail />} />
                    <Route path="/create-job" element={<CreateJob />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Layout>
              }
            />
          </Routes>
          </OnboardingGuard>
          </ProfileCompletionGuard>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
