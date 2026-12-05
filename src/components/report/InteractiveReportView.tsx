'use client';

import React, { useState } from 'react';
import { Download, Printer, ExternalLink, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { FinalSeoGeoPayload } from '@/tasks/final-report/deckBuilder';
import {
  BacklinkGrowthChart,
  SentimentGauge,
  ShareOfVoiceDonut,
  TopicVisibilityBarChart,
} from '@/components/charts/ReportVisualizations';

export function InteractiveReportView({
  payload,
  compact = false,
}: {
  payload: FinalSeoGeoPayload;
  compact?: boolean;
}) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  async function handleDownloadPptx() {
    setDownloading(true);
    setDownloadError(null);
    try {
      const res = await fetch('/api/tasks/final-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to export PPTX.');
      }
      const blob = await res.blob();
      const filename =
        res.headers.get('X-Output-Filename') ||
        `${payload.propertyName} - Final SEO-GEO Analysis Report.pptx`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            6-Slide Executive Deliverable
          </p>
          <h2 className="text-base font-bold text-navy-800">{payload.propertyName}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={handleDownloadPptx}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-700 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {downloading ? 'Generating Deck...' : 'Download .pptx'}
          </button>
        </div>
      </div>

      {downloadError && (
        <div className="no-print rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {downloadError}
        </div>
      )}

      {/* Slide 1: Cover */}
      <section className="print-break overflow-hidden rounded-2xl bg-navy-800 p-8 text-white shadow-md md:p-12">
        <div className="mb-4 h-1.5 w-16 rounded-full bg-sky-400" />
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-200">
          Slide 1 — Cover
        </p>
        <h1 className={`mt-3 font-bold tracking-tight ${compact ? 'text-2xl' : 'text-3xl md:text-4xl'}`}>
          {payload.propertyName}
        </h1>
        <p className="mt-2 text-lg font-medium text-sky-200">Final SEO/GEO Analysis Report</p>
        <p className="mt-6 text-xs text-slate-300">
          Organic Search • Backlinking & Authority • AI Visibility (ChatGPT, Perplexity, Gemini, AI Overviews)
        </p>
      </section>

      {/* Slide 2: Total Keyword Ranking Summary */}
      <section className="print-break rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Slide 2 — Step 1 Deliverable
            </p>
            <h2 className="text-xl font-bold text-navy-800">Total Keyword Ranking Summary</h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            <ExternalLink className="h-3.5 w-3.5" />
            {payload.propertyName} - Organic Positions.xlsx
          </span>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-navy-800 text-white">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold">Top Keywords Gained</th>
                <th className="px-4 py-2.5 text-right font-semibold">Ranking</th>
                <th className="px-4 py-2.5 text-right font-semibold">Search Volume</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payload.topKeywords.slice(0, 11).map((k, idx) => (
                <tr key={`${k.keyword}-${idx}`} className={idx % 2 === 1 ? 'bg-slate-50' : ''}>
                  <td className="px-4 py-2.5 font-medium text-slate-800">{k.keyword}</td>
                  <td className="px-4 py-2.5 text-right font-semibold text-navy-800">#{k.ranking}</td>
                  <td className="px-4 py-2.5 text-right text-slate-600">
                    {k.volume !== null ? k.volume.toLocaleString() : '—'}
                  </td>
                </tr>
              ))}
              {payload.topKeywords.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-slate-400">
                    Upload Step 1 Organic Positions export to populate Top Keywords Gained.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Slide 3: Backlinking & Referring Domains */}
      <section className="print-break rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Slide 3 — Step 2 Deliverable
            </p>
            <h2 className="text-xl font-bold text-navy-800">Backlinking &amp; Referring Domains</h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            <ExternalLink className="h-3.5 w-3.5" />
            {payload.propertyName} - Referring Domains.xlsx
          </span>
        </div>

        <div className="mt-4 rounded-xl border border-sky-100 bg-sky-50/70 p-4 text-sm leading-relaxed text-slate-700">
          <span className="font-semibold text-navy-800">Progress Analysis: </span>
          {payload.backlinks.progressAnalysisText}
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              New Referring Domains (Top 3 Live &amp; Brand-Safe)
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-sm font-semibold text-emerald-900">
              {payload.backlinks.topNewReferringDomains.length > 0 ? (
                payload.backlinks.topNewReferringDomains.map((d) => <li key={d}>• {d}</li>)
              ) : (
                <li className="font-normal text-slate-500">None detected</li>
              )}
            </ul>
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-rose-800">
              Lost Referring Domains (2025)
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-sm font-semibold text-rose-900">
              {payload.backlinks.topLostReferringDomains2025.length > 0 ? (
                payload.backlinks.topLostReferringDomains2025.map((d) => <li key={d}>• {d}</li>)
              ) : (
                <li className="font-normal text-slate-500">No 2025 lost domains</li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-6 grid items-center gap-6 md:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-navy-800 text-white">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold">Metric</th>
                  <th className="px-4 py-2 text-right font-semibold">Backlinks</th>
                  <th className="px-4 py-2 text-right font-semibold">Ref Domains</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-2 text-slate-600">Project Start</td>
                  <td className="px-4 py-2 text-right font-medium">
                    {payload.backlinks.projectStartBacklinks ?? '—'}
                  </td>
                  <td className="px-4 py-2 text-right font-medium">
                    {payload.backlinks.projectStartRefDomains ?? '—'}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-slate-600">Project End (ascore &gt; 6)</td>
                  <td className="px-4 py-2 text-right font-medium">
                    {payload.backlinks.projectEndBacklinks ?? '—'}
                  </td>
                  <td className="px-4 py-2 text-right font-medium">
                    {payload.backlinks.projectEndRefDomains}
                  </td>
                </tr>
                <tr className="bg-slate-50 font-bold text-navy-800">
                  <td className="px-4 py-2">Gain</td>
                  <td className="px-4 py-2 text-right">
                    {payload.backlinks.backlinksGain ?? '—'}
                  </td>
                  <td className="px-4 py-2 text-right">
                    {payload.backlinks.refDomainsGain ?? '—'}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-slate-600">Authority Score 20–100</td>
                  <td colSpan={2} className="px-4 py-2 text-right font-bold text-emerald-700">
                    {payload.backlinks.highAuthorityCount20to100} domains
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <BacklinkGrowthChart
            startBacklinks={payload.backlinks.projectStartBacklinks}
            endBacklinks={payload.backlinks.projectEndBacklinks}
            startRefDomains={payload.backlinks.projectStartRefDomains}
            endRefDomains={payload.backlinks.projectEndRefDomains}
          />
        </div>
      </section>

      {/* Slide 4: AI Visibility KPIs */}
      <section className="print-break rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="border-b border-slate-100 pb-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Slide 4 — Step 3 Deliverable
          </p>
          <h2 className="text-xl font-bold text-navy-800">
            AI Visibility Progress — Executive Scorecard
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Monitored weekly across 4 AI platforms using 20 fixed guest queries
          </p>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Visibility Score</p>
            <p className="mt-1 text-3xl font-bold text-navy-800">
              {payload.aiVisibility.visibilityScorePct}%
            </p>
            <div className="mt-2 flex items-center gap-1 text-xs">
              {payload.aiVisibility.visibilityScorePct > 30 ? (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Above 30% benchmark
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5" /> Benchmark target: &gt;30%
                </span>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Brand Sentiment (0–100)</p>
            <p className="mt-1 text-3xl font-bold text-navy-800">
              {payload.aiVisibility.brandSentimentScore !== null
                ? payload.aiVisibility.brandSentimentScore
                : '—'}
            </p>
            <p className="mt-2 text-xs text-slate-500">50 = factual neutral; &gt;50 = positive</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Brand Mentions</p>
            <p className="mt-1 text-3xl font-bold text-navy-800">
              {payload.aiVisibility.brandMentions}
            </p>
            <p className="mt-2 text-xs text-slate-500">Total mentions across 4 AI engines</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Pages Cited</p>
            <p className="mt-1 text-3xl font-bold text-navy-800">
              {payload.aiVisibility.pagesCited}
            </p>
            <p className="mt-2 text-xs text-slate-500">Unique source URLs cited</p>
          </div>
        </div>

        <div className="mt-5">
          <SentimentGauge score={payload.aiVisibility.brandSentimentScore} />
        </div>
      </section>

      {/* Slide 5: Share of Voice & Top 10 Cited Domains */}
      <section className="print-break rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="border-b border-slate-100 pb-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Slide 5 — Step 4A Deliverable
          </p>
          <h2 className="text-xl font-bold text-navy-800">
            AI Visibility Progress — Share of Voice &amp; Top 10 Cited Domains
          </h2>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-bold text-navy-800">Competitive Share of Voice (100%)</h3>
            <ShareOfVoiceDonut entries={payload.aiVisibility.shareOfVoice} />
            <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-navy-800 text-white">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold">Property / Competitor</th>
                    <th className="px-3 py-2 text-right font-semibold">SOV %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payload.aiVisibility.shareOfVoice.map((c) => (
                    <tr key={c.hotelName} className={c.isClient ? 'bg-sky-50 font-bold' : ''}>
                      <td className="px-3 py-2 text-slate-800">{c.hotelName}</td>
                      <td className="px-3 py-2 text-right text-navy-800">{c.sovPct.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-bold text-navy-800">Top 10 Cited Domains</h3>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-navy-700 text-white">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-semibold">Rank</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Cited Domain</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Citations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payload.aiVisibility.top10CitedDomains.slice(0, 10).map((d, idx) => (
                    <tr key={d.domain} className={idx % 2 === 1 ? 'bg-slate-50' : ''}>
                      <td className="px-4 py-2 text-slate-400">#{idx + 1}</td>
                      <td className="px-4 py-2 font-medium text-slate-800">{d.domain}</td>
                      <td className="px-4 py-2 text-right font-semibold text-navy-800">
                        {d.citations}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Slide 6: Topic-Level AI Visibility */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="border-b border-slate-100 pb-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Slide 6 — Step 4B Deliverable
          </p>
          <h2 className="text-xl font-bold text-navy-800">
            AI Visibility Progress — Topic Visibility Breakdown
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Visibility Score across core guest intent prompts (Benchmark target: &gt;30%)
          </p>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <TopicVisibilityBarChart topics={payload.aiVisibility.topicScores} />
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-navy-800 text-white">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Guest Search Topic</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Visibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payload.aiVisibility.topicScores.map((t, idx) => (
                  <tr key={t.topic} className={idx % 2 === 1 ? 'bg-slate-50' : ''}>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{t.topic}</td>
                    <td
                      className={`px-4 py-2.5 text-right font-bold ${
                        t.visibilityPct >= 30 ? 'text-emerald-700' : 'text-slate-600'
                      }`}
                    >
                      {t.visibilityPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
