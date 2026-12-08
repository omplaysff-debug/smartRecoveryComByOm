import { ArrowRight, GitCompare, Info, PackageSearch } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ItemVisual } from '../components/ui/ItemVisual';
import { Link } from '../context/RouterContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import type { FoundItem, LostItem, SmartMatchResult } from '../types';

export function SmartMatchingPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [myMatches, setMyMatches] = useState<
    { lostItem: LostItem; matches: SmartMatchResult[] }[]
  >([]);
  const [campusPairs, setCampusPairs] = useState<
    { lostItem: LostItem; matches: SmartMatchResult[] }[]
  >([]);

  useEffect(() => {
    api
      .getMySmartMatches()
      .then((res) => {
        setMyMatches(res.myMatches);
        setCampusPairs(res.campusSuggestedPairs);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to run matching.'))
      .finally(() => setLoading(false));
  }, []);

  const sectionsToShow = myMatches.length > 0 ? myMatches : campusPairs;
  const showingCampusFallback = myMatches.length === 0 && campusPairs.length > 0;

  return (
    <DashboardLayout title="Smart Item Matching" breadcrumb="Intelligence / Candidate Matches">
      <div className="space-y-6">
        <div className="rounded-xl bg-violet-50/70 border border-violet-200 p-4 flex items-start gap-3">
          <Info className="w-5 h-5 text-violet-700 shrink-0 mt-0.5" />
          <div className="text-sm text-violet-950">
            <p className="font-semibold">Transparent Similarity Scoring</p>
            <p className="mt-0.5 text-violet-900/90 leading-relaxed">
              Matches compare Item Name (35%), Category (20%), Description Keywords (20%), Campus
              Location Proximity (15%), and Date Window (10%). Scores indicate similarity leads
              only—campus staff verify ownership prior to release.
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div key={n} className="h-48 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : sectionsToShow.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center">
            <PackageSearch className="w-10 h-10 text-slate-400 mx-auto" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No active lost item matches yet
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
              Submit a lost item report and our matching engine will continuously compare it
              against incoming found items.
            </p>
            <Link
              to="/report-lost"
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              Report Lost Item
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {showingCampusFallback && (
              <p className="text-sm font-medium text-slate-600">
                You have no active lost reports. Showing recent campus-wide suggested pairs:
              </p>
            )}

            {sectionsToShow.map(({ lostItem, matches }) => (
              <section
                key={lostItem._id}
                className="rounded-2xl bg-white border border-slate-200 overflow-hidden"
              >
                <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Lost Item · {lostItem.category} · {lostItem.lastSeenLocation} ·{' '}
                      <span className="font-mono tabular-nums">{lostItem.dateLost}</span>
                    </p>
                    <h2 className="text-base font-semibold text-slate-900 mt-0.5">
                      {lostItem.itemName}
                    </h2>
                  </div>
                  <Link
                    to={`/items/lost/${lostItem._id}`}
                    className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
                  >
                    View lost report →
                  </Link>
                </div>

                {matches.length === 0 ? (
                  <div className="p-6 text-sm text-slate-500">
                    No strong found-item candidates matched above threshold yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {matches.map((match) => {
                      const found = match.candidateItem as FoundItem;
                      return (
                        <div
                          key={found._id}
                          className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                        >
                          <div className="flex items-start gap-4 min-w-0 flex-1">
                            <ItemVisual
                              src={found.imageUrl}
                              alt={found.itemName}
                              category={found.category}
                              className="w-24 h-20 rounded-lg shrink-0 border border-slate-200"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="inline-flex items-center gap-1 font-mono font-bold text-violet-700 tabular-nums">
                                  <GitCompare className="w-3.5 h-3.5" />
                                  {match.confidenceScore}% match
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-medium text-slate-700">
                                  {match.confidenceLabel}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-500">
                                  {found.foundLocation} ({found.dateFound})
                                </span>
                              </div>

                              <h3 className="mt-1 text-base font-semibold text-slate-900">
                                {found.itemName}
                              </h3>
                              <p className="mt-1 text-sm text-slate-600 line-clamp-2">
                                {found.description}
                              </p>

                              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-500">
                                <span>Name {match.breakdown.nameScore}/35</span>
                                <span>Category {match.breakdown.categoryScore}/20</span>
                                <span>Keywords {match.breakdown.keywordScore}/20</span>
                                <span>Location {match.breakdown.locationScore}/15</span>
                                <span>Date {match.breakdown.dateScore}/10</span>
                              </div>

                              {match.matchedKeywords.length > 0 && (
                                <p className="mt-1.5 text-xs text-slate-500">
                                  Matched terms: {match.matchedKeywords.join(', ')}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <Link
                              to={`/items/found/${found._id}`}
                              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
                            >
                              <span>Inspect &amp; Claim</span>
                              <ArrowRight className="w-4 h-4" />
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
