import { ChevronLeft, ChevronRight, PackageSearch, RotateCcw, Search } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { ItemCard } from '../components/ui/ItemCard';
import { useAuth } from '../context/AuthContext';
import { Link, useRouter } from '../context/RouterContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { api } from '../services/api';
import {
  CAMPUS_LOCATIONS,
  ITEM_CATEGORIES,
  type FoundItem,
  type LostItem,
  type PaginationInfo,
} from '../types';

export function BrowseItemsPage({ mode }: { mode: 'lost' | 'found' }) {
  const { user } = useAuth();
  const { search: urlSearch } = useRouter();
  const initialQuery = new URLSearchParams(urlSearch).get('search') || '';

  const [search, setSearch] = useState(initialQuery);
  const [category, setCategory] = useState('All');
  const [location, setLocation] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [mineOnly, setMineOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<(LostItem | FoundItem)[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    total: 0,
    page: 1,
    limit: 9,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const q = new URLSearchParams(urlSearch).get('search') || '';
    setSearch(q);
    setPage(1);
  }, [urlSearch]);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        search,
        category,
        location,
        dateFrom,
        dateTo,
        sort,
        page,
        limit: 9,
        mine: mineOnly || undefined,
      };
      const res =
        mode === 'lost'
          ? await api.getLostItems(params)
          : await api.getFoundItems(params);
      setItems(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load items.');
    } finally {
      setLoading(false);
    }
  }, [mode, search, category, location, dateFrom, dateTo, sort, page, mineOnly]);

  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setLocation('All');
    setDateFrom('');
    setDateTo('');
    setSort('newest');
    setMineOnly(false);
    setPage(1);
  };

  const isLost = mode === 'lost';
  const title = isLost ? 'Lost Items Directory' : 'Found Items Directory';

  const content = (
    <div className="space-y-6">
      {/* Header row for public view or action row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            {isLost
              ? 'Search active reports of missing student belongings across campus.'
              : 'Browse items turned in across campus desks and verify ownership to claim.'}
          </p>
        </div>

        <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          <Link
            to="/lost-items"
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              isLost ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Lost Items
          </Link>
          <Link
            to="/found-items"
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              !isLost ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Found Items
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <section className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by item name or keywords..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="All">All Categories</option>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by campus location"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="All">All Campus Locations</option>
              {CAMPUS_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as 'newest' | 'oldest');
                setPage(1);
              }}
              aria-label="Sort order"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-2 text-slate-600">
              <span>From</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="px-2 py-1 border border-slate-200 rounded-md font-mono text-slate-800"
              />
            </label>
            <label className="inline-flex items-center gap-2 text-slate-600">
              <span>To</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                className="px-2 py-1 border border-slate-200 rounded-md font-mono text-slate-800"
              />
            </label>

            {user && (
              <label className="inline-flex items-center gap-2 text-slate-700 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={mineOnly}
                  onChange={(e) => {
                    setMineOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>My Reports Only</span>
              </label>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="text-slate-500 font-mono tabular-nums">
              {pagination.total} item{pagination.total === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="rounded-xl bg-white border border-slate-200 overflow-hidden">
              <div className="h-48 bg-slate-100 animate-pulse" />
              <div className="p-5 space-y-3">
                <div className="h-4 w-24 bg-slate-100 rounded animate-pulse" />
                <div className="h-5 w-3/4 bg-slate-100 rounded animate-pulse" />
                <div className="h-10 bg-slate-100 rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center">
          <PackageSearch className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            No matching {isLost ? 'lost' : 'found'} items
          </h3>
          <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
            Try clearing your search filters or report an item directly to notify campus desks.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Clear Filters
            </button>
            {user && (
              <Link
                to={isLost ? '/report-lost' : '/report-found'}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                {isLost ? 'Report Lost Item' : 'Report Found Item'}
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <ItemCard key={item._id} item={item} type={mode} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            Page {pagination.page} of {pagination.totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (user) {
    return (
      <DashboardLayout title={title} breadcrumb={`Catalog / ${isLost ? 'Lost' : 'Found'}`}>
        {content}
      </DashboardLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-6 py-10">{content}</div>
    </PublicLayout>
  );
}
