import {
  BarChart3,
  Bell,
  ClipboardCheck,
  FilePlus2,
  GitCompare,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageSearch,
  Search,
  ShieldCheck,
  Sparkles,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useRouter } from '../context/RouterContext';
import { useToast } from '../context/ToastContext';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function DashboardLayout({
  title,
  breadcrumb,
  children,
}: {
  title: string;
  breadcrumb?: string;
  children: React.ReactNode;
}) {
  const { user, unreadNotifications, logout } = useAuth();
  const { pathname, navigate } = useRouter();
  const { showToast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');

  const isAdmin = user?.role === 'admin';

  const studentNav: NavItem[] = [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Report Lost Item', to: '/report-lost', icon: FilePlus2 },
    { label: 'Report Found Item', to: '/report-found', icon: Sparkles },
    { label: 'Lost Items', to: '/lost-items', icon: PackageSearch },
    { label: 'Found Items', to: '/found-items', icon: Search },
    { label: 'Smart Matching', to: '/smart-matching', icon: GitCompare },
    { label: 'Recovery Requests', to: '/recovery-requests', icon: ClipboardCheck },
    {
      label: 'Notifications',
      to: '/notifications',
      icon: Bell,
      badge: unreadNotifications,
    },
    { label: 'My Profile', to: '/profile', icon: UserCircle },
  ];

  const adminNav: NavItem[] = [
    { label: 'Admin Overview', to: '/admin', icon: LayoutDashboard },
    { label: 'Manage Students', to: '/admin/users', icon: Users },
    { label: 'Manage Items', to: '/admin/items', icon: PackageSearch },
    { label: 'Recovery Requests', to: '/admin/requests', icon: ClipboardCheck },
    { label: 'Analytics & Charts', to: '/admin/analytics', icon: BarChart3 },
    {
      label: 'Notifications',
      to: '/notifications',
      icon: Bell,
      badge: unreadNotifications,
    },
    { label: 'Lost Catalog', to: '/lost-items', icon: Search },
    { label: 'Found Catalog', to: '/found-items', icon: GitCompare },
  ];

  const navItems = isAdmin ? adminNav : studentNav;

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalQuery.trim();
    if (!q) return;
    navigate(`/found-items?search=${encodeURIComponent(q)}`);
  };

  const handleLogout = async () => {
    await logout();
    showToast('You have been signed out.', 'info');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-900 whitespace-nowrap"
          >
            <span className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span>CampusTrace</span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-slate-100 bg-violet-50/40">
          <p className="text-xs font-medium text-violet-800 truncate">
            {isAdmin ? 'Campus Admin Console' : 'Student Recovery Portal'}
          </p>
          <p className="text-xs text-slate-500 truncate mt-0.5">{user?.email}</p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="inline-flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`ml-2 px-1.5 py-0.5 text-[11px] font-mono tabular-nums rounded-md ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-violet-100 text-violet-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-1">
          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>Public Home</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              {breadcrumb && (
                <p className="text-xs text-slate-500 truncate">{breadcrumb}</p>
              )}
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <form onSubmit={handleGlobalSearch} className="hidden md:block relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search campus items..."
                aria-label="Global search campus items"
                className="w-60 lg:w-72 pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
              />
            </form>

            <Link
              to="/notifications"
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-violet-600 text-white text-[10px] font-mono tabular-nums flex items-center justify-center">
                  {unreadNotifications}
                </span>
              )}
            </Link>

            <Link
              to={isAdmin ? '/admin' : '/profile'}
              className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-slate-200"
            >
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 font-semibold text-xs flex items-center justify-center">
                {(user?.fullName || 'U').slice(0, 2).toUpperCase()}
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-slate-900 leading-none truncate max-w-[120px]">
                  {user?.fullName}
                </p>
                <p className="text-[11px] text-slate-500 mt-1 leading-none">
                  {isAdmin ? 'Administrator' : user?.studentId}
                </p>
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
