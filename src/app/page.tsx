import Link from 'next/link';
import { ArrowRight, BarChart3, FileSpreadsheet, Presentation, ShieldCheck } from 'lucide-react';
import { PROPERTY_PRESETS } from '@/tasks/final-report/sampleData';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-navy-900 text-white">
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
          <p className="text-xs font-bold uppercase tracking-widest text-sky-300">
            Hospitality SEO &amp; AI Visibility Platform
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight md:text-5xl">
            SEO &amp; GEO Visibility Studio
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300">
            Transform raw Semrush Organic Positions, Referring Domains, and weekly 4-platform AI
            Visibility exports into clean, brand-safe Excel workbooks and the standardized 6-slide
            executive report.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/studio"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-3 text-sm font-bold text-navy-900 shadow hover:bg-sky-300"
            >
              Open 4-Step Operator Studio
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/report/demo"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-500 px-5 py-3 text-sm font-semibold text-white hover:bg-navy-800"
            >
              View Interactive 6-Slide Report
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-6 py-12">
        <section className="grid gap-5 md:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <FileSpreadsheet className="h-6 w-6 text-navy-800" />
            <h2 className="mt-3 text-sm font-bold text-navy-800">Step 1: Organic Positions</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Extracts Top 8–11 gained keywords and outputs styled{' '}
              <code>Organic Positions.xlsx</code> for Slide 2.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <ShieldCheck className="h-6 w-6 text-emerald-700" />
            <h2 className="mt-3 text-sm font-bold text-navy-800">Step 2: Ref Domains Crawler</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Enforces <code>ascore &gt; 6</code>, isolates 2025 Lost Domains, verifies live HTML
              brand safety, and builds Slide 3 KPIs.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <BarChart3 className="h-6 w-6 text-sky-700" />
            <h2 className="mt-3 text-sm font-bold text-navy-800">Step 3: AI Visibility (GEO)</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Computes Visibility (&gt;30%), Sentiment (50 baseline), 100% normalized SOV, Top 10
              Cited Domains, and Topic scores.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <Presentation className="h-6 w-6 text-indigo-700" />
            <h2 className="mt-3 text-sm font-bold text-navy-800">Step 4: 6-Slide Deck &amp; Web</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Generates <code>Final SEO-GEO Analysis Report.pptx</code> and an interactive client
              scorecard with PDF print view.
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-navy-800">
            Reference Hospitality Property Presets
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PROPERTY_PRESETS.map((p) => (
              <Link
                key={p.slug}
                href={`/report/${p.slug}`}
                className="rounded-xl border border-slate-200 p-4 transition hover:border-navy-700 hover:bg-slate-50"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
                  {p.brandGroup} • {p.market}
                </p>
                <p className="mt-1 text-sm font-bold text-navy-800">{p.propertyName}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
