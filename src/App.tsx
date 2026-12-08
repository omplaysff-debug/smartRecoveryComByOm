import React, { useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Link, RouterProvider, useRouter } from './context/RouterContext';
import { ToastProvider } from './context/ToastContext';
import { PublicLayout } from './layouts/PublicLayout';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import {
  AdminAnalyticsPage,
  AdminItemsPage,
  AdminRequestsPage,
  AdminUsersPage,
} from './pages/AdminManagePages';
import {
  AdminLoginPage,
  ForgotPasswordPage,
  ResetPasswordPage,
  StudentLoginPage,
  StudentRegisterPage,
} from './pages/AuthPages';
import { BrowseItemsPage } from './pages/BrowseItemsPage';
import { ItemDetailsPage } from './pages/ItemDetailsPage';
import { LandingPage } from './pages/LandingPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { RecoveryRequestsPage } from './pages/RecoveryRequestsPage';
import { ReportItemPage } from './pages/ReportItemPage';
import { SmartMatchingPage } from './pages/SmartMatchingPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';

function ProtectedRoute({
  requiredRole,
  children,
}: {
  requiredRole?: 'student' | 'admin';
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const { navigate } = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate(requiredRole === 'admin' ? '/admin/login' : '/login');
      return;
    }
    if (requiredRole && user.role !== requiredRole) {
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    }
  }, [loading, user, requiredRole, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user || (requiredRole && user.role !== requiredRole)) {
    return null;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { pathname } = useRouter();

  // Dynamic route: /items/:type/:id
  const itemMatch = pathname.match(/^\/items\/(lost|found)\/([^/]+)$/);
  if (itemMatch) {
    return (
      <ItemDetailsPage
        type={itemMatch[1] as 'lost' | 'found'}
        id={decodeURIComponent(itemMatch[2])}
      />
    );
  }

  switch (pathname) {
    case '/':
      return <LandingPage />;
    case '/about':
      return <AboutPage />;
    case '/register':
      return <StudentRegisterPage />;
    case '/login':
      return <StudentLoginPage />;
    case '/admin/login':
      return <AdminLoginPage />;
    case '/forgot-password':
      return <ForgotPasswordPage />;
    case '/reset-password':
      return <ResetPasswordPage />;
    case '/lost-items':
      return <BrowseItemsPage mode="lost" />;
    case '/found-items':
      return <BrowseItemsPage mode="found" />;

    // Student routes
    case '/dashboard':
      return (
        <ProtectedRoute requiredRole="student">
          <StudentDashboardPage />
        </ProtectedRoute>
      );
    case '/report-lost':
      return (
        <ProtectedRoute requiredRole="student">
          <ReportItemPage mode="lost" />
        </ProtectedRoute>
      );
    case '/report-found':
      return (
        <ProtectedRoute requiredRole="student">
          <ReportItemPage mode="found" />
        </ProtectedRoute>
      );
    case '/smart-matching':
      return (
        <ProtectedRoute requiredRole="student">
          <SmartMatchingPage />
        </ProtectedRoute>
      );
    case '/recovery-requests':
      return (
        <ProtectedRoute requiredRole="student">
          <RecoveryRequestsPage />
        </ProtectedRoute>
      );
    case '/profile':
      return (
        <ProtectedRoute requiredRole="student">
          <ProfilePage />
        </ProtectedRoute>
      );

    // Shared authenticated route
    case '/notifications':
      return (
        <ProtectedRoute>
          <NotificationsPage />
        </ProtectedRoute>
      );

    // Admin routes
    case '/admin':
      return (
        <ProtectedRoute requiredRole="admin">
          <AdminDashboardPage />
        </ProtectedRoute>
      );
    case '/admin/users':
      return (
        <ProtectedRoute requiredRole="admin">
          <AdminUsersPage />
        </ProtectedRoute>
      );
    case '/admin/items':
      return (
        <ProtectedRoute requiredRole="admin">
          <AdminItemsPage />
        </ProtectedRoute>
      );
    case '/admin/requests':
      return (
        <ProtectedRoute requiredRole="admin">
          <AdminRequestsPage />
        </ProtectedRoute>
      );
    case '/admin/analytics':
      return (
        <ProtectedRoute requiredRole="admin">
          <AdminAnalyticsPage />
        </ProtectedRoute>
      );

    default:
      return (
        <PublicLayout>
          <div className="max-w-lg mx-auto px-6 py-20 text-center">
            <h1 className="text-3xl font-bold text-slate-900">Page Not Found</h1>
            <p className="mt-2 text-sm text-slate-600">
              The campus recovery page you requested does not exist.
            </p>
            <Link
              to="/"
              className="mt-6 inline-block px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              Return Home
            </Link>
          </div>
        </PublicLayout>
      );
  }
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <RouterProvider>
          <AppRoutes />
        </RouterProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
