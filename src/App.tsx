import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { SidebarNav } from './components/layout/SidebarNav';
import { EmailVerificationBanner } from './features/auth/EmailVerificationBanner';
import { TopNavbar } from './components/layout/TopNavbar';
import { LoadingOverlay } from './components/ui/LoadingOverlay';
import { PageSkeleton } from './components/ui/Skeleton';
import { NotificationsProvider } from './context/NotificationsContext';
import { useAuth } from './hooks/useAuth';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useNotifications } from './hooks/useNotifications';
import { validateAuthSession } from './middleware/authMiddleware';

// Fichiers des pages de l'espace étudiant, préchargeables
const PAGES = {
  dashboard: () => import('./pages/DashboardPage'),
  internships: () => import('./pages/InternshipsPage'),
  applications: () => import('./pages/ApplicationsPage'),
  portfolio: () => import('./pages/PortfolioPage'),
  stageRequest: () => import('./pages/StageRequestPage'),
  notifications: () => import('./pages/NotificationsPage'),
  settings: () => import('./pages/SettingsPage'),
};

const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
);
const ResetPasswordPage = lazy(() =>
  import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
);
const VerifyEmailPage = lazy(() =>
  import('./pages/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage })),
);
const GoogleDonePage = lazy(() =>
  import('./pages/GoogleDonePage').then((m) => ({ default: m.GoogleDonePage })),
);
const GoogleCompletePage = lazy(() =>
  import('./pages/GoogleCompletePage').then((m) => ({ default: m.GoogleCompletePage })),
);
const DashboardPage = lazy(() => PAGES.dashboard().then((m) => ({ default: m.DashboardPage })));
const InternshipsPage = lazy(() => PAGES.internships().then((m) => ({ default: m.InternshipsPage })));
const ApplicationsPage = lazy(() => PAGES.applications().then((m) => ({ default: m.ApplicationsPage })));
const PortfolioPage = lazy(() => PAGES.portfolio().then((m) => ({ default: m.PortfolioPage })));
const StageRequestPage = lazy(() => PAGES.stageRequest().then((m) => ({ default: m.StageRequestPage })));
const NotificationsPage = lazy(() => PAGES.notifications().then((m) => ({ default: m.NotificationsPage })));
const SettingsPage = lazy(() => PAGES.settings().then((m) => ({ default: m.SettingsPage })));

function StudentShell() {
  const { student, isLoading, isProfileLoading } = useAuth();
  const location = useLocation();

  if (isLoading || isProfileLoading) {
    return <LoadingOverlay visible fullScreen message="Vérification de votre session..." />;
  }

  const session = validateAuthSession(student);
  if (!session.authenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <NotificationsProvider>
      <StudentLayout />
    </NotificationsProvider>
  );
}

function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isProfileLoading } = useAuth();

  if (isProfileLoading) {
    return <LoadingOverlay visible fullScreen message="Vérification de votre session..." />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function StudentLayout() {
  const { unreadCount } = useNotifications();
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const drawerOpen = mobileMenuOpen && !isDesktop;

  // Une fois l'écran affiché, les autres pages sont téléchargées quand le navigateur est libre
  useEffect(() => {
    // Pas de préchargement si l'étudiant économise ses données
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData) return;
    const prefetch = () => Object.values(PAGES).forEach((load) => void load().catch(() => {}));
    // Après un délai, pour ne pas concurrencer les données de la page ouverte
    const timer = window.setTimeout(prefetch, 5000);
    return () => window.clearTimeout(timer);
  }, []);

  // Menu mobile : fond figé et fermeture avec Échap
  useEffect(() => {
    if (!drawerOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [drawerOpen]);

  return (
    <div className="flex min-h-screen bg-(--bg-page) text-(--text-primary)">
      <SidebarNav
        unreadNotificationsCount={unreadCount}
        collapsed={sidebarCollapsed && isDesktop}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={drawerOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          unreadNotificationsCount={unreadCount}
        />
        <main className="flex-1 p-4 sm:p-6">
          <div className="@container mx-auto max-w-7xl">
            <EmailVerificationBanner />
            <Suspense fallback={<PageSkeleton />}>
              {/* key = page : la transition se rejoue à chaque changement de page */}
              <div key={location.pathname} className="page-enter">
                <Outlet />
              </div>
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingOverlay visible fullScreen message="Chargement..." />}>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />

          <Route
            path="/forgot-password"
            element={
              <PublicOnlyRoute>
                <ForgotPasswordPage />
              </PublicOnlyRoute>
            }
          />
          {/* Ouverts même connecté : le lien reçu par e-mail doit toujours fonctionner */}
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/auth/google/done" element={<GoogleDonePage />} />
          <Route path="/auth/google/complete" element={<GoogleCompletePage />} />

          <Route element={<StudentShell />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/internships" element={<InternshipsPage />} />
            <Route path="/applications" element={<ApplicationsPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/stage-request" element={<StageRequestPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
