import Link from 'next/link';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { buildDemoReportPayload, PROPERTY_PRESETS } from '@/tasks/final-report/sampleData';
import { InteractiveReportView } from '@/components/report/InteractiveReportView';

export default function ReportPage({
  params,
}: {
  params: { slug: string };
}) {
  const payload = buildDemoReportPayload(params.slug);

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-4">
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Studio
            </Link>
            <div className="flex items-center gap-1.5 text-sm font-bold text-navy-800">
              <Sparkles className="h-4 w-4 text-sky-600" />
              Executive SEO/GEO Report
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PROPERTY_PRESETS.slice(0, 4).map((p) => (
              <Link
                key={p.slug}
                href={`/report/${p.slug}`}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  params.slug === p.slug
                    ? 'bg-navy-800 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {p.market}
              </Link>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <InteractiveReportView payload={payload} />
      </main>
    </div>
  );
}
