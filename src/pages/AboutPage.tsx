import { ArrowRight, Building2, CheckCircle2, Lock, Scale } from 'lucide-react';
import React from 'react';
import { Link } from '../context/RouterContext';
import { PublicLayout } from '../layouts/PublicLayout';

export function AboutPage() {
  const desks = [
    {
      name: 'Student Union Info Desk',
      hours: 'Mon – Sun · 07:30 – 22:00',
      notes: 'Primary drop-off for wallets, keys, and campus ID cards.',
    },
    {
      name: 'Main Library Circulation Desk',
      hours: 'Mon – Sat · 08:00 – 23:00',
      notes: 'Holds laptops, chargers, textbooks, and study accessories.',
    },
    {
      name: 'Science & Engineering Hall Room 104',
      hours: 'Mon – Fri · 08:30 – 18:00',
      notes: 'Lab equipment, calculators, headphones, and notebooks.',
    },
  ];

  return (
    <PublicLayout>
      <section className="border-b border-slate-200 bg-gradient-to-b from-white to-blue-50/35">
        <div className="max-w-5xl mx-auto px-6 py-16">
          <p className="text-sm font-medium text-blue-700">About CampusTrace</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            Built to return campus belongings accurately and transparently.
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl">
            Every semester, hundreds of laptops, textbooks, residence keys, and student IDs are
            misplaced across lecture halls and dining commons. CampusTrace replaces scattered
            bulletin boards with a structured, auditable campus recovery registry.
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 py-14 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <Scale className="w-5 h-5 text-blue-600" />
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              Transparent Similarity Scoring
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Smart Matching surfaces potential lost-and-found pairs using weighted text, category,
              building proximity, and date comparisons—clearly labeled as suggested leads rather than
              automated ownership proof.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <Lock className="w-5 h-5 text-violet-600" />
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              Privacy &amp; Ownership Verification
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Proof-of-ownership details submitted during a recovery claim are restricted to the
              claimant and verified campus administrators before an item is released.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              End-to-End Recovery Tracking
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Both students and staff can monitor every claim across Pending, Under Review,
              Approved, and Recovered stages with instant notifications.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-blue-700" />
            <h2 className="text-xl font-semibold text-slate-900">
              Campus Collection &amp; Verification Desks
            </h2>
          </div>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5">
            {desks.map((desk) => (
              <div key={desk.name} className="rounded-xl bg-white border border-slate-200 p-5">
                <h3 className="text-sm font-semibold text-slate-900">{desk.name}</h3>
                <p className="mt-1 text-xs font-mono text-blue-700">{desk.hours}</p>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{desk.notes}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              <span>Create Student Account</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/found-items"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:border-blue-300 rounded-lg transition-colors"
            >
              <span>Search Found Items</span>
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
