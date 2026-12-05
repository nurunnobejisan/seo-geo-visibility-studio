'use client';

import React, { useState } from 'react';
import { Download, Printer, ExternalLink, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { FinalSeoGeoPayload } from '@/tasks/final-report/deckBuilder';
import {
  BacklinkGrowthChart,
  KeywordRankDistributionBar,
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
        const rawText = await res.text();
        let errMsg = 'Failed to export PPTX.';
        try {
          const parsed = JSON.parse(rawText) as { error?: string };
          if (parsed.error) errMsg = parsed.error;
        } catch {
          if (rawText) errMsg = rawText.slice(0, 180);
        }
        throw new Error(errMsg);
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
      {/* Dark Slate-900 Executive Action Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900 px-6 py-4 text-white shadow-lg">
        <div>
          <p className="font-display text-[11px] font-bold uppercase tracking-wider text-brand">
            6-Slide Executive Deliverable
          </p>
          <h2 className="font-display text-base font-bold text-white">{payload.propertyName}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-semibold text-white transition hover:border-slate-500 hover:bg-slate-700"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={handleDownloadPptx}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 font-display text-xs font-bold text-slate-900 shadow-glow transition hover:bg-brand-light disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {downloading ? 'Generating Deck...' : 'Download .pptx'}
          </button>
        </div>
      </div>

      {downloadError && (
        <div className="no-print rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {downloadError}
        </div>
      )}

      {/* Slide 1: Cover */}
      <section className="print-break overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 p-8 text-white shadow-card md:p-12">
        <div className="mb-5 h-1.5 w-16 rounded-full bg-brand" />
        <p className="font-display text-xs font-bold uppercase tracking-widest text-brand">
          Slide 01 • Cover
        </p>
        <h1
          className={`mt-3 font-display font-extrabold tracking-tight text-white ${
            compact ? 'text-2xl' : 'text-3xl md:text-4xl'
          }`}
        >
          {payload.propertyName}
        </h1>
        <p className="mt-2 font-display text-lg font-medium text-slate-300">
          Final SEO/GEO Analysis Report
        </p>
        <p className="mt-6 text-xs text-slate-400">
          Organic Search • Backlinking &amp; Authority • AI Visibility (ChatGPT, Perplexity, Gemini,
          AI Overviews)
        </p>
      </section>

      {/* Slide 2: Total Keyword Ranking Summary */}
      <section className="print-break rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-400">
              Slide 02 • Step 1 Deliverable
            </p>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Total Keyword Ranking Summary
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand-50 px-3 py-1 text-xs font-semibold text-slate-800">
            <ExternalLink className="h-3.5 w-3.5 text-brand-dark" />
            {payload.propertyName} - Organic Positions.xlsx
          </span>
        </div>

        {payload.rankBuckets && (
          <div className="mt-5">
            <KeywordRankDistributionBar buckets={payload.rankBuckets} />
          </div>
        )}

        <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200/80">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="px-4 py-3 text-left font-display text-xs font-bold uppercase tracking-wider">
                  Top Keywords Gained
                </th>
                <th className="px-4 py-3 text-right font-display text-xs font-bold uppercase tracking-wider">
                  Ranking
                </th>
                <th className="px-4 py-3 text-right font-display text-xs font-bold uppercase tracking-wider">
                  Search Volume
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payload.topKeywords.slice(0, 11).map((k, idx) => (
                <tr key={`${k.keyword}-${idx}`} className={idx % 2 === 1 ? 'bg-slate-50/70' : ''}>
                  <td className="px-4 py-2.5 font-medium text-slate-800">{k.keyword}</td>
                  <td className="px-4 py-2.5 text-right">
                    <span className="rounded-md bg-brand-50 px-2 py-0.5 font-semibold text-slate-900 border border-brand/30">
                      #{k.ranking}
                    </span>
                  </td>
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
      <section className="print-break rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-400">
              Slide 03 • Step 2 Deliverable
            </p>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Backlinking &amp; Referring Domains
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand-50 px-3 py-1 text-xs font-semibold text-slate-800">
            <ExternalLink className="h-3.5 w-3.5 text-brand-dark" />
            {payload.propertyName} - Referring Domains.xlsx
          </span>
        </div>

        <div className="mt-4 rounded-2xl border border-brand/30 bg-brand-50/70 p-4 text-sm leading-relaxed text-slate-800">
          <span className="font-display font-bold text-slate-900">Progress Analysis: </span>
          {payload.backlinks.progressAnalysisText}
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-emerald-800">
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

          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-rose-800">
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
          <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="px-4 py-2.5 text-left font-display text-xs font-bold uppercase">
                    Metric
                  </th>
                  <th className="px-4 py-2.5 text-right font-display text-xs font-bold uppercase">
                    Backlinks
                  </th>
                  <th className="px-4 py-2.5 text-right font-display text-xs font-bold uppercase">
                    Ref Domains
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-2.5 text-slate-600">Project Start</td>
                  <td className="px-4 py-2.5 text-right font-medium">
                    {payload.backlinks.projectStartBacklinks ?? '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium">
                    {payload.backlinks.projectStartRefDomains ?? '—'}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-slate-600">Project End (ascore &gt; 6)</td>
                  <td className="px-4 py-2.5 text-right font-medium">
                    {payload.backlinks.projectEndBacklinks ?? '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium">
                    {payload.backlinks.projectEndRefDomains}
                  </td>
                </tr>
                <tr className="bg-brand-50/70 font-bold text-slate-900">
                  <td className="px-4 py-2.5">Gain</td>
                  <td className="px-4 py-2.5 text-right">
                    {payload.backlinks.backlinksGain ?? '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {payload.backlinks.refDomainsGain ?? '—'}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-slate-600">Authority Score 20–100</td>
                  <td colSpan={2} className="px-4 py-2.5 text-right font-bold text-emerald-700">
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

      {/* Slide 4: AI Visibility Progress (Framed Screenshot/KPIs + How to Read This Report) */}
      <section className="print-break rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-400">
              Slide 04 • Step 3 Deliverable
            </p>
            <h2 className="font-display text-2xl font-bold text-[#4C1D95]">
              AI Visibility Progress
            </h2>
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 bg-slate-50 font-display text-xs font-bold text-slate-700">
            4
          </span>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          {/* Left Panel: Framed Screenshot or KPI Scorecard */}
          <div className="space-y-4 lg:col-span-8">
            {payload.aiVisibility.slide4Image?.dataUrl ? (
              <div className="overflow-hidden rounded-2xl border-2 border-slate-200 bg-white p-3 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={payload.aiVisibility.slide4Image.dataUrl}
                  alt="AI Visibility Progress Dashboard"
                  className="mx-auto max-h-[460px] w-full rounded-xl object-contain"
                />
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Visibility Score
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                  {payload.aiVisibility.visibilityScorePct}%
                </p>
                <div className="mt-1 flex items-center gap-1 text-[11px]">
                  {payload.aiVisibility.visibilityScorePct > 30 ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" /> &gt;30% target
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                      <AlertTriangle className="h-3 w-3" /> Target: &gt;30%
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Brand Sentiment
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                  {payload.aiVisibility.brandSentimentScore !== null
                    ? payload.aiVisibility.brandSentimentScore
                    : '—'}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">50 = factual neutral</p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Brand Mentions
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                  {payload.aiVisibility.brandMentions}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">Across 4 AI platforms</p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Pages Cited
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                  {payload.aiVisibility.pagesCited}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">Unique URLs cited</p>
              </div>
            </div>

            {!payload.aiVisibility.slide4Image?.dataUrl && (
              <SentimentGauge score={payload.aiVisibility.brandSentimentScore} />
            )}
          </div>

          {/* Right Panel: How to Read This Report */}
          <div className="rounded-2xl border-2 border-[#4C1D95] bg-white p-5 text-[11px] leading-relaxed text-slate-700 lg:col-span-4">
            <h3 className="font-display text-sm font-bold text-slate-900 underline">
              How to Read This Report:
            </h3>
            <p className="mt-3">
              <strong className="text-slate-900">VISIBILITY SCORE:</strong> Every week we monitor
              each AI using 20 fixed guest queries.{' '}
              <span className="font-semibold italic text-rose-700">
                There is no established KPI target for AI visibility. For the time being, we are
                using the historical SEO ranking success rate of &gt;30% as our target. But the
                higher the number, the better.
              </span>
            </p>
            <p className="mt-2.5">
              <strong className="text-slate-900">BRAND SENTIMENT:</strong> Measures
              positive/neutral/negative connotations of AI responses. Closer to 50 is factual
              neutral; above 50 indicates positive references.
            </p>
            <p className="mt-2.5">
              <strong className="text-slate-900">BRAND MENTIONS:</strong> Total mentions across the
              4 AI platforms monitored. Higher is better.
            </p>
            <p className="mt-2.5">
              <strong className="text-slate-900">PAGES CITED:</strong> Total unique URLs cited by
              AI engines. See Top 10 Cited Domains on Slide 5.
            </p>
          </div>
        </div>
      </section>

      {/* Slide 5: Share of Voice & Top 10 Cited Domains */}
      <section className="print-break rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card md:p-8">
        <div className="border-b border-slate-100 pb-4">
          <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-400">
            Slide 05 • Step 4A Deliverable
          </p>
          <h2 className="font-display text-xl font-bold text-slate-900">
            AI Visibility Progress — Share of Voice &amp; Top 10 Cited Domains
          </h2>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 font-display text-sm font-bold text-slate-900">
              Competitive Share of Voice (100%)
            </h3>
            <ShareOfVoiceDonut entries={payload.aiVisibility.shareOfVoice} />
            <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200/80">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-900 text-white">
                  <tr>
                    <th className="px-3 py-2.5 text-left font-display font-bold uppercase">
                      Property / Competitor
                    </th>
                    <th className="px-3 py-2.5 text-right font-display font-bold uppercase">
                      SOV %
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payload.aiVisibility.shareOfVoice.map((c) => (
                    <tr key={c.hotelName} className={c.isClient ? 'bg-brand-50 font-bold' : ''}>
                      <td className="px-3 py-2 text-slate-800">{c.hotelName}</td>
                      <td className="px-3 py-2 text-right text-slate-900">
                        {c.sovPct.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="mb-2 font-display text-sm font-bold text-slate-900">
              Top 10 Cited Domains
            </h3>
            <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-900 text-white">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-display text-xs font-bold uppercase">
                      Rank
                    </th>
                    <th className="px-4 py-2.5 text-left font-display text-xs font-bold uppercase">
                      Cited Domain
                    </th>
                    <th className="px-4 py-2.5 text-right font-display text-xs font-bold uppercase">
                      Citations
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payload.aiVisibility.top10CitedDomains.slice(0, 10).map((d, idx) => (
                    <tr key={d.domain} className={idx % 2 === 1 ? 'bg-slate-50/70' : ''}>
                      <td className="px-4 py-2 text-slate-400">#{idx + 1}</td>
                      <td className="px-4 py-2 font-medium text-slate-800">{d.domain}</td>
                      <td className="px-4 py-2 text-right font-semibold text-slate-900">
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
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card md:p-8">
        <div className="border-b border-slate-100 pb-4">
          <p className="font-display text-xs font-bold uppercase tracking-wider text-slate-400">
            Slide 06 • Step 4B Deliverable
          </p>
          <h2 className="font-display text-xl font-bold text-slate-900">
            AI Visibility Progress — Topic Visibility Breakdown
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Visibility Score across core guest intent prompts (Benchmark target: &gt;30%)
          </p>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <TopicVisibilityBarChart topics={payload.aiVisibility.topicScores} />
          <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="px-4 py-2.5 text-left font-display text-xs font-bold uppercase">
                    Guest Search Topic
                  </th>
                  <th className="px-4 py-2.5 text-right font-display text-xs font-bold uppercase">
                    Visibility
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payload.aiVisibility.topicScores.map((t, idx) => (
                  <tr key={t.topic} className={idx % 2 === 1 ? 'bg-slate-50/70' : ''}>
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
