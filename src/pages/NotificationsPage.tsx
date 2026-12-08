import { Bell, Check, CheckCheck, GitCompare, PackageCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from '../context/RouterContext';
import { useToast } from '../context/ToastContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import type { AppNotification } from '../types';

export function NotificationsPage() {
  const { refreshUnreadCount } = useAuth();
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = async () => {
    try {
      const res = await api.getNotifications();
      setNotifications(res.notifications);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, []);

  const handleMarkRead = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      await refreshUnreadCount();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      await refreshUnreadCount();
      showToast('All notifications marked as read.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <DashboardLayout title="Notifications" breadcrumb="Workspace / Alerts & Updates">
      <div className="max-w-4xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-slate-600">
            Smart match alerts, recovery claim submissions, and staff status updates.
          </p>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap self-start"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark All as Read ({unreadCount})</span>
            </button>
          )}
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-20 rounded-xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center">
            <Bell className="w-10 h-10 text-slate-400 mx-auto" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">All caught up</h2>
            <p className="mt-1 text-sm text-slate-600">
              Notifications appear here when potential matches or claim updates occur.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                  n.isRead ? 'bg-white' : 'bg-blue-50/35'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      n.type === 'match_found'
                        ? 'bg-violet-50 text-violet-700'
                        : 'bg-blue-50 text-blue-700'
                    }`}
                  >
                    {n.type === 'match_found' ? (
                      <GitCompare className="w-4 h-4" />
                    ) : (
                      <PackageCheck className="w-4 h-4" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono tabular-nums">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                      {!n.isRead && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-blue-700">Unread</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-0.5 text-sm font-semibold text-slate-900">{n.title}</h3>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">{n.message}</p>

                    {n.relatedItemId &&
                      (n.relatedItemType === 'lost' || n.relatedItemType === 'found') && (
                        <Link
                          to={`/items/${n.relatedItemType}/${n.relatedItemId}`}
                          className="inline-block mt-2 text-xs font-semibold text-blue-700 hover:underline"
                        >
                          Open related report →
                        </Link>
                      )}
                  </div>
                </div>

                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n._id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-blue-300 rounded-lg shrink-0 self-start sm:self-center"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mark Read</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
