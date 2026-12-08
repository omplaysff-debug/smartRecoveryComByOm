import {
  ArrowRight,
  BellRing,
  ClipboardCheck,
  GitCompare,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ItemCard } from '../components/ui/ItemCard';
import { Link, useRouter } from '../context/RouterContext';
import { PublicLayout } from '../layouts/PublicLayout';
import { api } from '../services/api';
import type { FoundItem } from '../types';

export function LandingPage() {
  const { navigate } = useRouter();
  const [overview, setOverview] = useState<{
    stats: {
      totalLost: number;
      totalFound: number;
      recoveredCount: number;
      registeredStudents: number;
      recoveryRate: number;
    };
    recentFound: FoundItem[];
  } | null>(null);

  useEffect(() => {
    api
      .getPublicOverview()
      .then(setOverview)
      .catch(() => {});
  }, []);

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-white via-blue-50/35 to-violet-50/35">
        <div className="max-w-7xl mx-auto px-6 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-blue-700">
                Campus Lost &amp; Found Operations
              </p>
              <h1
                className="mt-3 text-slate-900 font-bold tracking-tight leading-[1.08]"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.5rem)',
                  textWrap: 'balance',
                }}
              >
                Recover lost campus property with verified matching.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                CampusTrace connects students, campus security desks, and building coordinators in
                one unified recovery registry. Report missing gear, compare scored matches, and
                claim items with verified proof of ownership.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors whitespace-nowrap"
                >
                  <span>Open Student Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/found-items"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-200 hover:border-blue-300 rounded-xl transition-colors whitespace-nowrap"
                >
                  <Search className="w-4 h-4 text-blue-600" />
                  <span>Browse Found Catalog</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] lg:min-h-[400px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/hero_campus_quad_1796704297053.jpg"
                  alt="Modern university student commons campus quad"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-column live database stats row below hero split */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <p className="text-xs font-medium text-slate-500">Active Lost Reports</p>
              <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
                {overview ? overview.stats.totalLost : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <p className="text-xs font-medium text-slate-500">Found Items Logged</p>
              <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
                {overview ? overview.stats.totalFound : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <p className="text-xs font-medium text-slate-500">Successful Recoveries</p>
              <p className="mt-2 text-2xl sm:text-3xl font-bold text-blue-700 font-mono tabular-nums">
                {overview ? overview.stats.recoveredCount : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <p className="text-xs font-medium text-slate-500">Registered Students</p>
              <p className="mt-2 text-2xl sm:text-3xl font-bold text-violet-700 font-mono tabular-nums">
                {overview ? overview.stats.registeredStudents : '—'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Asymmetric Bento Section */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Designed for rapid campus recovery
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Every lost or found report follows a structured intake workflow with transparent
            similarity scoring and staff-verified pickup release.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-7 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <GitCompare className="w-5 h-5" />
              </div>
              <h3 className="mt-5 text-xl font-semibold text-slate-900">
                01. Transparent Smart Item Matching
              </h3>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                When a student logs a lost laptop, wallet, or textbook, CampusTrace compares item
                titles, categories, description keywords, adjacent campus buildings, and report
                dates—presenting an itemized confidence breakdown without falsely claiming verified
                ownership.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div>
                <p className="text-slate-500">Item Name</p>
                <p className="font-mono font-semibold text-slate-900 mt-0.5">35% weight</p>
              </div>
              <div>
                <p className="text-slate-500">Category</p>
                <p className="font-mono font-semibold text-slate-900 mt-0.5">20% weight</p>
              </div>
              <div>
                <p className="text-slate-500">Keywords</p>
                <p className="font-mono font-semibold text-slate-900 mt-0.5">20% weight</p>
              </div>
              <div>
                <p className="text-slate-500">Location</p>
                <p className="font-mono font-semibold text-slate-900 mt-0.5">15% weight</p>
              </div>
              <div>
                <p className="text-slate-500">Date Window</p>
                <p className="font-mono font-semibold text-slate-900 mt-0.5">10% weight</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-violet-50/45 p-7 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-white border border-violet-200 text-violet-700 flex items-center justify-center">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <h3 className="mt-5 text-xl font-semibold text-slate-900">
                02. Verified Ownership Claims
              </h3>
              <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                Students submit serial numbers, stickers, or distinguishing marks as proof.
                Campus administrators review claims and track pickup status from Pending to
                Recovered.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-violet-200/60 flex items-center justify-between text-xs font-medium text-violet-800">
              <span>5-stage recovery audit trail</span>
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="inline-flex items-center gap-1 hover:underline"
              >
                Register <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              03. Campus Zone Directory
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Filter reports across 9 campus buildings including Main Library, Science Hall, and
              Student Union Commons.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <BellRing className="w-4 h-4" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              04. Real-Time Match Alerts
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Receive instant in-app alerts when a newly found item resembles your lost report or
              when staff approve your pickup claim.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              05. Administrative Governance
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Dedicated admin portal for student directory oversight, report moderation, and
              monthly recovery analytics.
            </p>
          </div>
        </div>
      </section>

      {/* Recently Found Items Preview */}
      <section className="border-t border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                Recently Turned-In Campus Items
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Latest found property logged by students and campus staff desks.
              </p>
            </div>
            <Link
              to="/found-items"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              <span>View all found items</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {(overview?.recentFound || []).map((item) => (
              <ItemCard key={item._id} item={item} type="found" />
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
