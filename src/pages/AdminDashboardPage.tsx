import { ArrowRight, BarChart3, ClipboardCheck, PackageSearch, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { LostVsFoundChart, RecoveryRateDonut } from '../components/ui/Charts';
import { StatusText } from '../components/ui/StatusText';
import { Link } from '../context/RouterContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import type { AdminAnalyticsData, RecoveryStatus } from '../types';

export function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dash, setDash] = useState<{
    stats: {
      totalStudents: number;
      totalLostItems: number;
      totalFoundItems: number;
      totalRecoveryRequests: number;
      recoveredItems: number;
      pendingReports: number;
      pendingRequests: number;
    };
    recentRequests: {
      _id: string;
      itemName: string;
      claimantName: string;
      status: RecoveryStatus;
      createdAt: string;
    }[];
  } | null>(null);
  const [analytics, setAnalytics] = useState<AdminAnalyticsData | null>(null);

  useEffect(() => {
    Promise.all([api.getAdminDashboard(), api.getAdminAnalytics()])
      .then(([d, a]) => {
        setDash(d);
        setAnalytics(a);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load admin console.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Admin Overview" breadcrumb="Administration / Campus Operations">
      <div className="space-y-8">
        {/* Quick Admin Navigation */}
        <section className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-slate-600">
            Live campus recovery metrics, verification queues, and moderation tools.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/admin/requests"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Review Claims ({dash?.stats.pendingRequests ?? 0})</span>
            </Link>
            <Link
              to="/admin/items"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-blue-300 rounded-lg whitespace-nowrap"
            >
              <PackageSearch className="w-4 h-4" />
              <span>Moderate Items</span>
            </Link>
            <Link
              to="/admin/users"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-blue-300 rounded-lg whitespace-nowrap"
            >
              <Users className="w-4 h-4" />
              <span>Manage Students</span>
            </Link>
            <Link
              to="/admin/analytics"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-violet-800 bg-violet-50 border border-violet-200 hover:bg-violet-100 rounded-lg whitespace-nowrap"
            >
              <BarChart3 className="w-4 h-4" />
              <span>Full Analytics</span>
            </Link>
          </div>
        </section>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* 6 KPI Stat Cards */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'Registered Students', value: dash?.stats.totalStudents, cls: 'text-slate-900' },
            { label: 'Lost Items', value: dash?.stats.totalLostItems, cls: 'text-blue-700' },
            { label: 'Found Items', value: dash?.stats.totalFoundItems, cls: 'text-violet-700' },
            { label: 'Recovery Requests', value: dash?.stats.totalRecoveryRequests, cls: 'text-slate-900' },
            { label: 'Recovered Items', value: dash?.stats.recoveredItems, cls: 'text-emerald-700' },
            { label: 'Pending Reports', value: dash?.stats.pendingReports, cls: 'text-amber-700' },
          ].map((k) => (
            <div key={k.label} className="rounded-xl bg-white border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">{k.label}</p>
              {loading ? (
                <div className="mt-2 h-7 w-12 rounded bg-slate-100 animate-pulse" />
              ) : (
                <p className={`mt-2 text-2xl font-bold font-mono tabular-nums ${k.cls}`}>
                  {k.value ?? 0}
                </p>
              )}
            </div>
          ))}
        </section>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Monthly Lost vs. Found &amp; Recovered Activity
                </h2>
                <p className="text-xs text-slate-500">Live aggregation across campus reports</p>
              </div>
              <Link
                to="/admin/analytics"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
              >
                <span>Deep Dive</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {analytics ? (
              <LostVsFoundChart data={analytics.monthlySeries} />
            ) : (
              <div className="h-56 bg-slate-100 rounded-xl animate-pulse" />
            )}
          </section>

          <section className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recovery Success Rate</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Proportion of logged campus reports resolved
              </p>
            </div>
            <div className="my-6">
              {analytics ? (
                <RecoveryRateDonut
                  rate={analytics.summary.recoverySuccessRate}
                  recovered={analytics.summary.totalRecovered}
                  total={analytics.summary.totalLost + analytics.summary.totalFound}
                />
              ) : (
                <div className="h-36 bg-slate-100 rounded-xl animate-pulse" />
              )}
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>Approved / Completed Claims</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {analytics?.summary.approvedRequests ?? 0} / {analytics?.summary.totalRequests ?? 0}
              </span>
            </div>
          </section>
        </div>

        {/* Recent Recovery Queue */}
        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Recovery Claims</h2>
            <Link to="/admin/requests" className="text-xs font-semibold text-blue-700 hover:underline">
              Manage all requests →
            </Link>
          </div>
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : !dash?.recentRequests.length ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No recovery requests submitted yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3 font-medium">Found Item</th>
                    <th className="px-6 py-3 font-medium">Claimant</th>
                    <th className="px-6 py-3 font-medium">Submitted</th>
                    <th className="px-6 py-3 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dash.recentRequests.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 font-medium text-slate-900">{r.itemName}</td>
                      <td className="px-6 py-3.5 text-slate-600">{r.claimantName}</td>
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-500 tabular-nums">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <StatusText status={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
