import { ArrowRight, ClipboardCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { StatusText } from '../components/ui/StatusText';
import { Link } from '../context/RouterContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import type { RecoveryRequest } from '../types';

export function RecoveryRequestsPage() {
  const [requests, setRequests] = useState<RecoveryRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getMyRecoveryRequests()
      .then((res) => setRequests(res.requests))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load requests.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="My Recovery Requests" breadcrumb="Workspace / Recovery Claims">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-slate-600">
            Monitor verification progress for found items you have claimed across campus.
          </p>
          <Link
            to="/found-items"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap self-start"
          >
            <span>Browse Found Items</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center">
            <ClipboardCheck className="w-10 h-10 text-slate-400 mx-auto" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No recovery requests submitted yet
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Locate a matching found item and submit proof of ownership to start a claim.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((req) => (
              <article
                key={req._id}
                className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="font-mono tabular-nums">
                      Submitted {new Date(req.createdAt).toLocaleDateString()}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{req.foundItem?.foundLocation || 'Campus Desk'}</span>
                    <span aria-hidden="true">·</span>
                    <StatusText status={req.status} />
                  </div>

                  <h3 className="text-base font-semibold text-slate-900">
                    {req.foundItem?.itemName || 'Found Item'}
                  </h3>

                  <p className="text-sm text-slate-600">
                    <span className="font-medium text-slate-700">Proof submitted:</span>{' '}
                    {req.proofOfOwnership}
                  </p>

                  {req.adminNotes && (
                    <p className="text-xs text-blue-800 bg-blue-50/70 border border-blue-100 rounded-lg px-3 py-2 mt-2">
                      Staff Note: {req.adminNotes}
                    </p>
                  )}
                </div>

                {req.foundItem && (
                  <Link
                    to={`/items/found/${req.foundItem._id}`}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 self-start md:self-center"
                  >
                    View Found Item
                  </Link>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
