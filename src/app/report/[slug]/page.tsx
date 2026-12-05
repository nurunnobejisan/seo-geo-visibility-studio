import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { buildDemoReportPayload, PROPERTY_PRESETS } from '@/tasks/final-report/sampleData';
import { ReportPageClient } from '@/components/report/ReportPageClient';

export default function ReportPage({
  params,
}: {
  params: { slug: string };
}) {
  const payload = buildDemoReportPayload(params.slug);

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <header className="no-print glass-nav sticky top-0 z-30 border-b border-slate-200/80">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-4">
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand hover:bg-brand-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Studio
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand font-display text-xs font-black text-slate-900">
                SGV
              </div>
              <span className="font-display text-sm font-bold text-slate-900">
                Executive SEO/GEO Report
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PROPERTY_PRESETS.slice(0, 4).map((p) => (
              <Link
                key={p.slug}
                href={`/report/${p.slug}`}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  params.slug === p.slug
                    ? 'bg-slate-900 text-brand'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-brand hover:bg-brand-50'
                }`}
              >
                {p.market}
              </Link>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <ReportPageClient slug={params.slug} demoPayload={payload} />
      </main>
    </div>
  );
}
