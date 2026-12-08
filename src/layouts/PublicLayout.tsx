import { Menu, ShieldCheck, X } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useRouter } from '../context/RouterContext';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { pathname } = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: 'Overview', to: '/' },
    { label: 'Browse Lost', to: '/lost-items' },
    { label: 'Browse Found', to: '/found-items' },
    { label: 'About Us', to: '/about' },
    { label: 'Admin Portal', to: '/admin/login' },
  ];

  const primaryActionTo = user
    ? user.role === 'admin'
      ? '/admin'
      : '/dashboard'
    : '/login';
  const primaryActionLabel = user ? 'Open Console' : 'Sign In';

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand wordmark */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <span className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span>CampusTrace</span>
          </Link>

          {/* Zone 2: 5 single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            {navLinks.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-blue-700 ${
                    active ? 'text-blue-700 font-semibold' : ''
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={primaryActionTo}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {primaryActionLabel}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-6 py-4 space-y-2">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-slate-700 hover:text-blue-700"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-slate-100">
              <Link
                to={primaryActionTo}
                onClick={() => setMobileOpen(false)}
                className="w-full inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg"
              >
                {primaryActionLabel}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="text-sm font-semibold text-slate-900">CampusTrace</p>
            <p className="mt-1 text-xs text-slate-500">
              Smart Campus Recovery System for Students &amp; Campus Operations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
            <Link to="/about" className="hover:text-blue-700">
              About Us
            </Link>
            <Link to="/lost-items" className="hover:text-blue-700">
              Lost Catalog
            </Link>
            <Link to="/found-items" className="hover:text-blue-700">
              Found Catalog
            </Link>
            <Link to="/register" className="hover:text-blue-700">
              Student Registration
            </Link>
            <Link to="/admin/login" className="hover:text-blue-700">
              Admin Console
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
