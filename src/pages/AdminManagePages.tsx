import { Search, Trash2, UserCheck, UserX } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import {
  CategoryDistributionChart,
  LostVsFoundChart,
  RecoveryRateDonut,
} from '../components/ui/Charts';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { StatusText } from '../components/ui/StatusText';
import { Link } from '../context/RouterContext';
import { useToast } from '../context/ToastContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import type {
  AdminAnalyticsData,
  RecoveryRequest,
  RecoveryStatus,
  User,
} from '../types';

export function AdminUsersPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState<(User & { reportsCount: number; requestsCount: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [targetUser, setTargetUser] = useState<User | null>(null);
  const [updating, setUpdating] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminUsers(search);
      setUsers(res.users);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load students.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, showToast]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const confirmToggle = async () => {
    if (!targetUser) return;
    setUpdating(true);
    try {
      await api.toggleUserStatus(targetUser._id, !targetUser.isActive);
      showToast(
        `${targetUser.fullName} is now ${!targetUser.isActive ? 'active' : 'suspended'}.`,
        'success'
      );
      await loadUsers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update user.', 'error');
    } finally {
      setUpdating(false);
      setTargetUser(null);
    }
  };

  return (
    <DashboardLayout title="Manage Students" breadcrumb="Administration / Student Directory">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative max-w-sm w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, Student ID, department..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {users.length} registered student{users.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : users.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No student accounts match your query.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 font-medium">Student</th>
                    <th className="px-5 py-3 font-medium">Student ID</th>
                    <th className="px-5 py-3 font-medium">Department</th>
                    <th className="px-5 py-3 font-medium text-right">Reports</th>
                    <th className="px-5 py-3 font-medium text-right">Claims</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{u.fullName}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-700">{u.studentId}</td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {u.department} · {u.yearOfStudy}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-700">
                        {u.reportsCount}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-700">
                        {u.requestsCount}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`text-xs font-medium ${
                            u.isActive ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setTargetUser(u)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                            u.isActive
                              ? 'text-red-700 bg-red-50 hover:bg-red-100'
                              : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                          }`}
                        >
                          {u.isActive ? (
                            <>
                              <UserX className="w-3.5 h-3.5" />
                              <span>Suspend</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Reactivate</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(targetUser)}
        title={targetUser?.isActive ? 'Suspend Student Account' : 'Reactivate Student Account'}
        description={
          targetUser?.isActive
            ? `Suspending ${targetUser.fullName} will block sign-in until reactivated.`
            : `Restore campus portal access for ${targetUser?.fullName}?`
        }
        confirmLabel={targetUser?.isActive ? 'Suspend Account' : 'Reactivate Account'}
        destructive={Boolean(targetUser?.isActive)}
        loading={updating}
        onConfirm={confirmToggle}
        onCancel={() => setTargetUser(null)}
      />
    </DashboardLayout>
  );
}

export function AdminItemsPage() {
  const { showToast } = useToast();
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [reports, setReports] = useState<
    {
      _id: string;
      reportType: 'lost' | 'found';
      itemName: string;
      category: string;
      location: string;
      date: string;
      status: string;
      reporterName: string;
      imageUrl: string;
      description: string;
      createdAt: string;
    }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<{
    _id: string;
    reportType: 'lost' | 'found';
    itemName: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminReports({
        type: typeFilter,
        status: statusFilter,
        search,
      });
      setReports(res.reports);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load reports.', 'error');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, statusFilter, search, showToast]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleStatusChange = async (
    reportType: 'lost' | 'found',
    id: string,
    status: string
  ) => {
    try {
      await api.moderateReport(reportType, id, status);
      showToast(`Report updated to ${status}.`, 'success');
      await loadReports();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Moderation failed.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.reportType === 'lost') {
        await api.deleteLostItem(deleteTarget._id);
      } else {
        await api.deleteFoundItem(deleteTarget._id);
      }
      showToast('Inappropriate or duplicate report removed.', 'info');
      await loadReports();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout title="Manage Item Reports" breadcrumb="Administration / Moderation">
      <div className="space-y-6">
        <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items, locations, reporters..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">Lost &amp; Found</option>
            <option value="lost">Lost Reports Only</option>
            <option value="found">Found Reports Only</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            <option value="All">All Statuses</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Active">Active</option>
            <option value="Matched">Matched</option>
            <option value="Recovered">Recovered</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-14 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : reports.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No item reports match the current filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 font-medium">Item</th>
                    <th className="px-5 py-3 font-medium">Type &amp; Location</th>
                    <th className="px-5 py-3 font-medium">Reporter</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reports.map((r) => (
                    <tr key={`${r.reportType}-${r._id}`} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/items/${r.reportType}/${r._id}`}
                          className="font-medium text-slate-900 hover:text-blue-700"
                        >
                          {r.itemName}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {r.category} · <span className="font-mono tabular-nums">{r.date}</span>
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        <span className="capitalize font-medium text-slate-800">
                          {r.reportType}
                        </span>{' '}
                        · {r.location}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{r.reporterName}</td>
                      <td className="px-5 py-3.5">
                        <StatusText status={r.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <select
                            value={r.status}
                            onChange={(e) =>
                              handleStatusChange(r.reportType, r._id, e.target.value)
                            }
                            aria-label={`Change status for ${r.itemName}`}
                            className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-white"
                          >
                            <option value="Pending Review">Pending Review</option>
                            <option value="Active">Approve (Active)</option>
                            <option value="Matched">Matched</option>
                            <option value="Recovered">Recovered</option>
                            <option value="Rejected">Reject</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                _id: r._id,
                                reportType: r.reportType,
                                itemName: r.itemName,
                              })
                            }
                            aria-label={`Remove ${r.itemName}`}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Item Report"
        description={`Permanently delete "${deleteTarget?.itemName}" from the campus registry?`}
        confirmLabel="Remove Report"
        destructive
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}

export function AdminRequestsPage() {
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState('All');
  const [requests, setRequests] = useState<RecoveryRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAllRecoveryRequests(statusFilter);
      setRequests(res.requests);
      const initialNotes: Record<string, string> = {};
      res.requests.forEach((r) => {
        initialNotes[r._id] = r.adminNotes || '';
      });
      setNotesById(initialNotes);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load requests.', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, showToast]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleUpdate = async (id: string, status: RecoveryStatus) => {
    setSavingId(id);
    try {
      await api.updateRecoveryStatus(id, status, notesById[id] || '');
      showToast(`Claim status updated to ${status}.`, 'success');
      await loadRequests();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <DashboardLayout
      title="Manage Recovery Requests"
      breadcrumb="Administration / Ownership Verification"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {['All', 'Pending', 'Under Review', 'Approved', 'Rejected', 'Recovered'].map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              )
            )}
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {requests.length} request{requests.length === 1 ? '' : 's'}
          </span>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-36 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
            No recovery requests in this status view.
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((r) => (
              <article
                key={r._id}
                className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
                      <span className="font-mono tabular-nums">
                        {new Date(r.createdAt).toLocaleString()}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Claimant: {r.claimant?.fullName || 'Student'} ({r.claimant?.studentId})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{r.claimant?.email}</span>
                    </div>
                    <h3 className="mt-1 text-lg font-semibold text-slate-900">
                      {r.foundItem?.itemName || 'Found Item'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Found at {r.foundItem?.foundLocation} · {r.foundItem?.dateFound}
                    </p>
                  </div>
                  <StatusText status={r.status} />
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 text-sm space-y-1.5">
                  <p className="text-slate-900">
                    <span className="font-semibold">Proof of Ownership:</span>{' '}
                    {r.proofOfOwnership}
                  </p>
                  {r.additionalDetails && (
                    <p className="text-slate-600">
                      <span className="font-medium text-slate-700">Additional Details:</span>{' '}
                      {r.additionalDetails}
                    </p>
                  )}
                </div>

                <div className="flex flex-col lg:flex-row lg:items-center gap-3 pt-1">
                  <input
                    type="text"
                    value={notesById[r._id] || ''}
                    onChange={(e) =>
                      setNotesById((prev) => ({ ...prev, [r._id]: e.target.value }))
                    }
                    placeholder="Add staff verification or desk pickup notes..."
                    className="flex-1 px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    {(['Under Review', 'Approved', 'Rejected', 'Recovered'] as RecoveryStatus[]).map(
                      (nextStatus) => (
                        <button
                          key={nextStatus}
                          type="button"
                          disabled={savingId === r._id || r.status === nextStatus}
                          onClick={() => handleUpdate(r._id, nextStatus)}
                          className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-40 ${
                            nextStatus === 'Approved' || nextStatus === 'Recovered'
                              ? 'bg-blue-600 text-white hover:bg-blue-700'
                              : nextStatus === 'Rejected'
                                ? 'bg-red-50 text-red-700 hover:bg-red-100'
                                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                          }`}
                        >
                          {nextStatus}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export function AdminAnalyticsPage() {
  const [data, setData] = useState<AdminAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getAdminAnalytics()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load analytics.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Campus Analytics" breadcrumb="Administration / Reports & Insights">
      <div className="space-y-6">
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading || !data ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl bg-white border border-slate-200 p-5">
                <p className="text-xs text-slate-500">Total Lost Logged</p>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-blue-700">
                  {data.summary.totalLost}
                </p>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-5">
                <p className="text-xs text-slate-500">Total Found Logged</p>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-violet-700">
                  {data.summary.totalFound}
                </p>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-5">
                <p className="text-xs text-slate-500">Active Match Pairs</p>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {data.summary.totalMatches}
                </p>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-5">
                <p className="text-xs text-slate-500">Recovery Success Rate</p>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700">
                  {data.summary.recoverySuccessRate}%
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <section className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-6">
                <h2 className="text-base font-semibold text-slate-900 mb-1">
                  Monthly Recovery &amp; Intake Statistics
                </h2>
                <p className="text-xs text-slate-500 mb-5">
                  Comparison of lost reports, found turn-ins, and verified recoveries
                </p>
                <LostVsFoundChart data={data.monthlySeries} />
              </section>

              <section className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Overall Resolution Rate
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Percentage of campus items returned to owners
                  </p>
                </div>
                <div className="my-6">
                  <RecoveryRateDonut
                    rate={data.summary.recoverySuccessRate}
                    recovered={data.summary.totalRecovered}
                    total={data.summary.totalLost + data.summary.totalFound}
                  />
                </div>
              </section>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="rounded-2xl bg-white border border-slate-200 p-6">
                <h2 className="text-base font-semibold text-slate-900 mb-1">
                  Most Frequently Lost &amp; Found Categories
                </h2>
                <p className="text-xs text-slate-500 mb-5">
                  Blue indicates lost reports · Violet indicates found turn-ins
                </p>
                <CategoryDistributionChart data={data.categoryStats} />
              </section>

              <section className="rounded-2xl bg-white border border-slate-200 p-6">
                <h2 className="text-base font-semibold text-slate-900 mb-1">
                  Campus Location Hotspots
                </h2>
                <p className="text-xs text-slate-500 mb-5">
                  Buildings with highest reported item volume
                </p>
                <div className="divide-y divide-slate-100">
                  {data.locationHotspots.map((loc) => (
                    <div
                      key={loc.location}
                      className="py-3 flex items-center justify-between text-sm"
                    >
                      <span className="font-medium text-slate-800">{loc.location}</span>
                      <span className="font-mono text-xs tabular-nums text-slate-500">
                        {loc.lost} lost · {loc.found} found
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
