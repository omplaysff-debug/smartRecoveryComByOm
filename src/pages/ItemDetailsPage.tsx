import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  GitCompare,
  MapPin,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ItemVisual } from '../components/ui/ItemVisual';
import { StatusText } from '../components/ui/StatusText';
import { useAuth } from '../context/AuthContext';
import { Link, useRouter } from '../context/RouterContext';
import { useToast } from '../context/ToastContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { api } from '../services/api';
import type { FoundItem, LostItem, SmartMatchResult } from '../types';

export function ItemDetailsPage({
  type,
  id,
}: {
  type: 'lost' | 'found';
  id: string;
}) {
  const { user, refreshUnreadCount } = useAuth();
  const { navigate } = useRouter();
  const { showToast } = useToast();

  const [item, setItem] = useState<LostItem | FoundItem | null>(null);
  const [matches, setMatches] = useState<SmartMatchResult[]>([]);
  const [myLostItems, setMyLostItems] = useState<LostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Recovery request form state (for Found Items)
  const [proof, setProof] = useState('');
  const [additionalDetails, setAdditionalDetails] = useState('');
  const [linkedLostId, setLinkedLostId] = useState('');
  const [submittingClaim, setSubmittingClaim] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState(false);

  // Delete confirmation dialog
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    Promise.all([
      type === 'lost' ? api.getLostItem(id) : api.getFoundItem(id),
      api.getMatchesForItem(id, type).catch(() => ({ matches: [] })),
      user && type === 'found'
        ? api.getLostItems({ mine: true, limit: 20 }).catch(() => ({ items: [] }))
        : Promise.resolve({ items: [] }),
    ])
      .then(([itemRes, matchRes, lostRes]) => {
        setItem(itemRes.item);
        setMatches(matchRes.matches);
        setMyLostItems(lostRes.items as LostItem[]);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load item.'))
      .finally(() => setLoading(false));
  }, [type, id, user]);

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;
    setSubmittingClaim(true);
    try {
      await api.createRecoveryRequest({
        foundItemId: item._id,
        lostItemId: linkedLostId || undefined,
        proofOfOwnership: proof,
        additionalDetails,
      });
      await refreshUnreadCount();
      setClaimSuccess(true);
      setProof('');
      setAdditionalDetails('');
      showToast('Recovery request submitted for campus staff verification.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit request.', 'error');
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    setDeleting(true);
    try {
      if (type === 'lost') {
        await api.deleteLostItem(item._id);
      } else {
        await api.deleteFoundItem(item._id);
      }
      showToast('Report deleted.', 'info');
      navigate(type === 'lost' ? '/lost-items' : '/found-items');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  const isOwnerOrAdmin = Boolean(
    user && item && (item.reportedBy === user._id || user.role === 'admin')
  );

  const location = item
    ? type === 'lost'
      ? (item as LostItem).lastSeenLocation
      : (item as FoundItem).foundLocation
    : '';
  const date = item
    ? type === 'lost'
      ? (item as LostItem).dateLost
      : (item as FoundItem).dateFound
    : '';
  const time = item
    ? type === 'lost'
      ? (item as LostItem).approximateTime
      : (item as FoundItem).foundTime
    : '';

  const body = (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to={type === 'lost' ? '/lost-items' : '/found-items'}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {type === 'lost' ? 'Lost Items' : 'Found Items'}</span>
        </Link>

        {isOwnerOrAdmin && item && (
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Report</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="h-80 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      ) : error || !item ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
          <p className="mt-3 text-base font-semibold text-slate-900">{error || 'Item not found'}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <ItemVisual
                src={item.imageUrl}
                alt={item.itemName}
                category={item.category}
                className="w-full h-72 sm:h-80"
              />
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-600">
                    {type === 'lost' ? 'Lost Item Report' : 'Found Item Report'} · {item.category}
                  </span>
                  <StatusText status={item.status} />
                </div>

                <h2 className="mt-2.5 text-2xl font-bold text-slate-900">{item.itemName}</h2>
                <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                  {item.description}
                </p>

                <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-slate-100 text-sm">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-xs text-slate-500">
                        {type === 'lost' ? 'Last Seen Location' : 'Found Location'}
                      </dt>
                      <dd className="font-medium text-slate-900">{location}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Calendar className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-xs text-slate-500">
                        {type === 'lost' ? 'Date Lost' : 'Date Found'}
                      </dt>
                      <dd className="font-medium text-slate-900 font-mono tabular-nums">{date}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-xs text-slate-500">Approximate Time</dt>
                      <dd className="font-medium text-slate-900 font-mono tabular-nums">{time}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <UserIcon className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-xs text-slate-500">Reported By</dt>
                      <dd className="font-medium text-slate-900">
                        {item.reporterName || 'Campus Member'}
                      </dd>
                    </div>
                  </div>
                </dl>

                {type === 'lost' && (item as LostItem).contactInfo && (
                  <div className="mt-5 pt-4 border-t border-slate-100 text-sm">
                    <span className="text-xs text-slate-500">Contact Note: </span>
                    <span className="font-medium text-slate-900">
                      {(item as LostItem).contactInfo}
                    </span>
                  </div>
                )}

                {type === 'found' && (item as FoundItem).additionalInfo && (
                  <div className="mt-5 pt-4 border-t border-slate-100 text-sm">
                    <span className="text-xs text-slate-500">Holding / Desk Note: </span>
                    <span className="font-medium text-slate-900">
                      {(item as FoundItem).additionalInfo}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Recovery Claim Form for Found Items */}
          {type === 'found' && item.status !== 'Recovered' && item.status !== 'Rejected' && (
            <section className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-7">
              <h3 className="text-lg font-semibold text-slate-900">Submit Recovery Request</h3>
              <p className="mt-1 text-sm text-slate-600">
                Provide specific details that only the rightful owner would know (serial numbers,
                lock-screen text, contents, or distinguishing marks).
              </p>

              {!user ? (
                <div className="mt-5 rounded-xl bg-blue-50 border border-blue-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-sm text-blue-900">
                    Sign in with your student account to submit a verified ownership claim.
                  </p>
                  <Link
                    to="/login"
                    className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg whitespace-nowrap self-start"
                  >
                    Student Sign In
                  </Link>
                </div>
              ) : claimSuccess ? (
                <div className="mt-5 rounded-xl bg-emerald-50 border border-emerald-200 p-5 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-emerald-900">
                      Recovery request submitted
                    </p>
                    <p className="mt-1 text-sm text-emerald-800">
                      Track review progress anytime from your Recovery Requests queue.
                    </p>
                    <Link
                      to="/recovery-requests"
                      className="inline-block mt-3 text-xs font-semibold text-emerald-900 underline"
                    >
                      View My Recovery Requests →
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleClaimSubmit} className="mt-5 space-y-4">
                  {myLostItems.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Link to Your Lost Report (Optional)
                      </label>
                      <select
                        value={linkedLostId}
                        onChange={(e) => setLinkedLostId(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="">No linked lost report</option>
                        {myLostItems.map((l) => (
                          <option key={l._id} value={l._id}>
                            {l.itemName} ({l.lastSeenLocation})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Proof of Ownership
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={proof}
                      onChange={(e) => setProof(e.target.value)}
                      placeholder="Describe serial numbers, unique stickers, contents inside pockets, or passcode hints..."
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Additional Pickup Details (Optional)
                    </label>
                    <input
                      type="text"
                      value={additionalDetails}
                      onChange={(e) => setAdditionalDetails(e.target.value)}
                      placeholder="Preferred pickup hours or contact extension"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingClaim}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {submittingClaim ? 'Submitting Claim...' : 'Submit Recovery Request'}
                  </button>
                </form>
              )}
            </section>
          )}

          {/* Smart Matching Leads */}
          <section className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-7">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <GitCompare className="w-5 h-5 text-violet-600" />
                <h3 className="text-lg font-semibold text-slate-900">
                  Smart Item Matching Suggestions
                </h3>
              </div>
              <span className="text-xs text-slate-500">
                Suggested leads only · Staff verification required
              </span>
            </div>

            {matches.length === 0 ? (
              <p className="mt-4 text-sm text-slate-600">
                No close counterpart matches found yet. Our engine will notify the reporter if a
                matching report arrives.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {matches.slice(0, 4).map((m) => (
                  <div
                    key={m.candidateItem._id}
                    className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-violet-300 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-violet-700 tabular-nums">
                          {m.confidenceScore}% similarity
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{m.confidenceLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{m.candidateItem.category}</span>
                      </div>
                      <p className="text-base font-semibold text-slate-900 truncate">
                        {m.candidateItem.itemName}
                      </p>
                      <p className="text-xs text-slate-600">
                        Breakdown: Name {m.breakdown.nameScore}/35 · Category{' '}
                        {m.breakdown.categoryScore}/20 · Keywords {m.breakdown.keywordScore}/20 ·
                        Location {m.breakdown.locationScore}/15 · Date {m.breakdown.dateScore}/10
                      </p>
                    </div>

                    <Link
                      to={`/items/${m.candidateType}/${m.candidateItem._id}`}
                      className="px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-600 hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                    >
                      Inspect Candidate
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Delete Item Report"
        description="Are you sure you want to permanently remove this report? This action cannot be undone."
        confirmLabel="Delete Report"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );

  if (user) {
    return (
      <DashboardLayout title="Item Details" breadcrumb={`Catalog / ${type === 'lost' ? 'Lost' : 'Found'} / Details`}>
        {body}
      </DashboardLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-6 py-10">{body}</div>
    </PublicLayout>
  );
}
