import {
  ArrowRight,
  ClipboardCheck,
  FilePlus2,
  GitCompare,
  PackageSearch,
  Search,
  Sparkles,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { StatusText } from '../components/ui/StatusText';
import { useAuth } from '../context/AuthContext';
import { Link } from '../context/RouterContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState<{
    stats: {
      totalLostItems: number;
      totalFoundItems: number;
      myReports: number;
      recoveredItems: number;
      pendingRequests: number;
      unreadNotifications: number;
    };
    recentActivity: {
      id: string;
      type: 'lost' | 'found' | 'recovery';
      title: string;
      location: string;
      status: string;
      date: string;
    }[];
  } | null>(null);

  useEffect(() => {
    api
      .getStudentDashboard()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Student Dashboard" breadcrumb="Workspace / Overview">
      <div className="space-y-8">
        {/* Welcome & Quick Actions */}
        <section className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-blue-700">
              {user?.department} · {user?.yearOfStudy}
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              Welcome back, {user?.fullName}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Report missing belongings, review smart match alerts, or track open recovery claims.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/report-lost"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Report Lost Item</span>
            </Link>
            <Link
              to="/report-found"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-violet-800 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>Report Found Item</span>
            </Link>
            <Link
              to="/found-items"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <Search className="w-4 h-4" />
              <span>Browse Items</span>
            </Link>
            <Link
              to="/recovery-requests"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:border-blue-300 rounded-lg transition-colors whitespace-nowrap"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>My Recovery Requests</span>
            </Link>
          </div>
        </section>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* KPI Grid */}
        <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Total Lost Items', val: data?.stats.totalLostItems, accent: 'text-slate-900' },
            { label: 'Total Found Items', val: data?.stats.totalFoundItems, accent: 'text-slate-900' },
            { label: 'My Reports', val: data?.stats.myReports, accent: 'text-blue-700' },
            {
              label: 'Successfully Recovered',
              val: data?.stats.recoveredItems,
              accent: 'text-emerald-700',
            },
            {
              label: 'Pending Requests',
              val: data?.stats.pendingRequests,
              accent: 'text-violet-700',
            },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-white border border-slate-200 p-5">
              <p className="text-xs font-medium text-slate-500">{stat.label}</p>
              {loading ? (
                <div className="mt-2 h-8 w-16 rounded bg-slate-100 animate-pulse" />
              ) : (
                <p className={`mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums ${stat.accent}`}>
                  {stat.val ?? 0}
                </p>
              )}
            </div>
          ))}
        </section>

        {/* Recent Activity & Smart Match Shortcut */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="lg:col-span-2 rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
              <Link
                to="/recovery-requests"
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                View all claims →
              </Link>
            </div>

            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((k) => (
                  <div key={k} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : !data?.recentActivity.length ? (
              <div className="p-10 text-center">
                <PackageSearch className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="mt-3 text-sm font-medium text-slate-900">No activity recorded yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Submit a lost or found item report to start tracking recovery progress.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.recentActivity.map((act) => (
                  <div
                    key={`${act.type}-${act.id}`}
                    className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{act.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500 truncate">
                        {act.type === 'lost'
                          ? 'Lost Report'
                          : act.type === 'found'
                            ? 'Found Report'
                            : 'Recovery Claim'}{' '}
                        · {act.location} ·{' '}
                        <span className="font-mono tabular-nums">
                          {new Date(act.date).toLocaleDateString()}
                        </span>
                      </p>
                    </div>
                    <StatusText status={act.status} />
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center">
                <GitCompare className="w-5 h-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-slate-900">
                Smart Match Engine
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Automatically checks your active lost item reports against newly logged found
                items across all campus buildings using name, category, keywords, location, and
                date similarity.
              </p>
            </div>

            <div className="mt-6 space-y-2.5">
              <Link
                to="/smart-matching"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-lg transition-colors"
              >
                <span>Inspect Potential Matches</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/notifications"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <span>
                  Notifications ({data?.stats.unreadNotifications ?? 0} unread)
                </span>
              </Link>
            </div>
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}
