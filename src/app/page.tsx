import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  FileSpreadsheet,
  Presentation,
  ShieldCheck,
} from 'lucide-react';
import { PROPERTY_PRESETS } from '@/tasks/final-report/sampleData';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#f8fafc]">
      {/* Sticky Glassmorphic Header */}
      <header className="glass-nav sticky top-0 z-30 border-b border-slate-200/80">
        <div className="mx-auto flex h-[72px] max-w-5xl items-center justify-between px-6">
          <Link href="/" className="group flex items-center gap-3">
            <div className="flex h-[42px] w-[42px] items-center justify-center rounded-xl bg-brand font-display text-[15px] font-black text-slate-900 shadow-sm transition-transform group-hover:scale-105">
              SGV
            </div>
            <div className="flex flex-col justify-center">
              <span className="mt-0.5 block font-display text-[19px] font-black uppercase leading-none tracking-tight text-slate-900">
                SEO &amp; GEO
              </span>
              <span className="mt-1.5 block font-display text-[11px] font-light uppercase leading-none tracking-[0.22em] text-slate-700">
                VISIBILITY STUDIO
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/report/demo"
              className="hidden rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand hover:bg-brand-50 sm:inline-flex"
            >
              Demo Report
            </Link>
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 font-display text-xs font-bold text-brand transition hover:bg-slate-800"
            >
              Open Studio
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-10 px-6 py-10">
        {/* Hero Card */}
        <section className="rounded-3xl border border-slate-800 bg-slate-900 p-8 text-white shadow-card md:p-12">
          <span className="inline-flex items-center rounded-full border border-brand/40 bg-brand/10 px-3 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-brand">
            4-Step Hospitality SEO &amp; AI Visibility Engine
          </span>
          <h1 className="mt-4 max-w-3xl font-display text-3xl font-extrabold tracking-tight md:text-5xl">
            Turn raw Semrush &amp; AI exports into executive 6-slide reports.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 md:text-base">
            Clean Semrush Organic Positions and Referring Domains (with live brand-safety crawl
            verification), process 4-platform AI Visibility metrics, and export standardized Excel
            workbooks + 6-slide PowerPoint &amp; web decks in one studio.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/studio"
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3.5 font-display text-sm font-bold text-slate-900 shadow-glow transition hover:-translate-y-0.5 hover:bg-brand-light"
            >
              Launch 4-Step Operator Studio
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/report/demo"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-6 py-3.5 font-display text-sm font-semibold text-white transition hover:border-brand hover:text-brand"
            >
              View Interactive 6-Slide Report
            </Link>
          </div>
        </section>

        {/* 4-Step Pipeline Grid */}
        <section className="grid gap-5 md:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-600">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <p className="mt-3 font-display text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Step 01
            </p>
            <h2 className="mt-0.5 font-display text-sm font-bold text-slate-900">
              Organic Positions
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Extracts Top 8–11 gained keywords and outputs styled{' '}
              <code>Organic Positions.xlsx</code> for Slide 2.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <p className="mt-3 font-display text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Step 02
            </p>
            <h2 className="mt-0.5 font-display text-sm font-bold text-slate-900">
              Ref Domains Crawler
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Enforces <code>ascore &gt; 6</code>, isolates 2025 Lost Domains, verifies live HTML
              brand safety, and builds Slide 3 KPIs.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-purple-100 bg-purple-50 text-purple-600">
              <BarChart3 className="h-5 w-5" />
            </div>
            <p className="mt-3 font-display text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Step 03
            </p>
            <h2 className="mt-0.5 font-display text-sm font-bold text-slate-900">
              AI Visibility (GEO)
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Computes Visibility (&gt;30%), Sentiment (50 baseline), 100% normalized SOV, Top 10
              Cited Domains, and Topic scores.
            </p>
          </div>

          <div className="rounded-2xl border border-brand/40 bg-brand-50 p-5 shadow-card">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-slate-900">
              <Presentation className="h-5 w-5" />
            </div>
            <p className="mt-3 font-display text-[11px] font-bold uppercase tracking-wider text-brand-dark">
              Step 04
            </p>
            <h2 className="mt-0.5 font-display text-sm font-bold text-slate-900">
              6-Slide Deck &amp; Web
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Generates <code>Final SEO-GEO Analysis Report.pptx</code> and an interactive client
              scorecard with PDF print view.
            </p>
          </div>
        </section>

        {/* Reference Property Presets */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card md:p-8">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Reference Hospitality Property Presets
            </h2>
            <span className="text-xs font-medium text-slate-400">Click to preview report</span>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PROPERTY_PRESETS.map((p) => (
              <Link
                key={p.slug}
                href={`/report/${p.slug}`}
                className="group rounded-2xl border border-slate-200/80 p-4 transition-all hover:-translate-y-0.5 hover:border-brand hover:bg-brand-50/50 hover:shadow-sm"
              >
                <p className="font-display text-[11px] font-bold uppercase tracking-wider text-brand-dark">
                  {p.brandGroup} • {p.market}
                </p>
                <p className="mt-1 font-display text-sm font-bold text-slate-900 group-hover:text-slate-950">
                  {p.propertyName}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
