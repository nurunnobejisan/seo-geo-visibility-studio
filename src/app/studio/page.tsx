'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Clock,
  ExternalLink,
  FileDown,
  Layers,
  Sparkles,
} from 'lucide-react';
import { PROPERTY_PRESETS, buildDemoReportPayload } from '@/tasks/final-report/sampleData';
import type { Slide2KeywordSummary } from '@/tasks/semrush-positions/transformer';
import type { Slide3BacklinkSummary } from '@/tasks/semrush-refdomains/transformer';
import type { AiVisibilitySummary } from '@/tasks/ai-visibility/transformer';
import type { FinalSeoGeoPayload } from '@/tasks/final-report/deckBuilder';
import { RefDomainsTaskRow, type TaskLogEntry } from '@/components/tasks/RefDomainsTaskRow';
import {
  AiVisibilityTaskRow,
  FinalReportTaskRow,
  PositionsTaskRow,
} from '@/components/tasks/PipelineTaskRows';

function downloadCsvTemplate(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function StudioPage() {
  const [selectedPresetSlug, setSelectedPresetSlug] = useState<string>(PROPERTY_PRESETS[0].slug);
  const [customProperty, setCustomProperty] = useState<string>('');
  const [step1Summary, setStep1Summary] = useState<Slide2KeywordSummary | null>(null);
  const [step2Summary, setStep2Summary] = useState<Slide3BacklinkSummary | null>(null);
  const [step3Summary, setStep3Summary] = useState<AiVisibilitySummary | null>(null);
  const [logs, setLogs] = useState<TaskLogEntry[]>([]);

  const activePreset = PROPERTY_PRESETS.find((p) => p.slug === selectedPresetSlug);
  const activePropertyName =
    selectedPresetSlug === '__custom__'
      ? customProperty
      : (activePreset?.propertyName ?? '');

  const demoFallback = useMemo(
    () => buildDemoReportPayload(selectedPresetSlug === '__custom__' ? undefined : selectedPresetSlug),
    [selectedPresetSlug]
  );

  const combinedPayload: FinalSeoGeoPayload = useMemo(
    () => ({
      propertyName: activePropertyName || demoFallback.propertyName,
      topKeywords: step1Summary ? step1Summary.topKeywords : demoFallback.topKeywords,
      backlinks: step2Summary ?? demoFallback.backlinks,
      aiVisibility: step3Summary
        ? {
            visibilityScorePct: step3Summary.visibilityScorePct,
            brandSentimentScore: step3Summary.brandSentimentScore,
            brandMentions: step3Summary.brandMentions,
            pagesCited: step3Summary.pagesCited,
            shareOfVoice: step3Summary.shareOfVoice,
            top10CitedDomains: step3Summary.top10CitedDomains,
            topicScores: step3Summary.topicScores,
          }
        : demoFallback.aiVisibility,
    }),
    [activePropertyName, demoFallback, step1Summary, step2Summary, step3Summary]
  );

  function addLog(entry: TaskLogEntry) {
    setLogs((prev) => [entry, ...prev].slice(0, 12));
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Sidebar Property Selector */}
      <aside className="w-full border-b border-slate-200 bg-navy-900 p-6 text-white lg:min-h-screen lg:w-80 lg:border-b-0 lg:border-r">
        <Link href="/" className="flex items-center gap-2 text-sm font-bold tracking-tight text-sky-300">
          <Sparkles className="h-4 w-4" />
          SEO &amp; GEO Studio
        </Link>

        <div className="mt-7">
          <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
            <Building2 className="h-3.5 w-3.5" />
            Select Property
          </label>
          <select
            value={selectedPresetSlug}
            onChange={(e) => {
              setSelectedPresetSlug(e.target.value);
              setStep1Summary(null);
              setStep2Summary(null);
              setStep3Summary(null);
            }}
            className="mt-2 w-full rounded-lg border border-slate-700 bg-navy-800 px-3 py-2 text-xs text-white focus:border-sky-400 focus:outline-none"
          >
            {PROPERTY_PRESETS.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.propertyName}
              </option>
            ))}
            <option value="__custom__">+ Enter Custom Property Name...</option>
          </select>

          {selectedPresetSlug === '__custom__' && (
            <input
              type="text"
              value={customProperty}
              onChange={(e) => setCustomProperty(e.target.value)}
              placeholder="e.g., Residence Inn Houston Westchase"
              className="mt-2 w-full rounded-lg border border-slate-700 bg-navy-800 px-3 py-2 text-xs text-white placeholder-slate-400 focus:border-sky-400 focus:outline-none"
            />
          )}

          {!activePropertyName.trim() && (
            <p className="mt-2 text-xs text-amber-300">
              Select or enter a property name before uploading files.
            </p>
          )}
        </div>

        {/* Shareable Report Link */}
        <div className="mt-6 rounded-xl bg-navy-800 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
            Client Report Portal
          </p>
          <p className="mt-1 text-xs text-slate-300">
            Preview the interactive 6-slide executive scorecard for this property.
          </p>
          <Link
            href={`/report/${
              selectedPresetSlug === '__custom__' ? 'demo' : selectedPresetSlug
            }`}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-sky-400"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open Interactive Report
          </Link>
        </div>

        {/* Sample CSV Starters */}
        <div className="mt-6 space-y-2 border-t border-slate-700/70 pt-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Sample Raw Input CSVs
          </p>
          <button
            type="button"
            onClick={() =>
              downloadCsvTemplate(
                'sample-semrush-organic-positions.csv',
                'Keyword,Position,Previous position,Search Volume,Traffic,URL\nhotel houston westchase,2,9,1900,310,https://www.marriott.com/houwt\nextended stay houston tx,4,14,880,120,https://www.marriott.com/houwt\npet friendly hotel westheimer,5,11,720,95,https://www.marriott.com/houwt\nhotels with kitchenettes houston,6,18,590,80,https://www.marriott.com/houwt\nbusiness hotel westchase,7,13,480,65,https://www.marriott.com/houwt\nsuite hotel houston,4,8,390,54,https://www.marriott.com/houwt\nmeeting space westchase,8,19,260,30,https://www.marriott.com/houwt\ngroup hotel blocks houston,9,21,210,22,https://www.marriott.com/houwt'
              )
            }
            className="flex w-full items-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-left text-xs text-slate-200 hover:bg-navy-800"
          >
            <FileDown className="h-3.5 w-3.5 text-sky-300" />
            Sample Step 1 Positions CSV
          </button>
          <button
            type="button"
            onClick={() =>
              downloadCsvTemplate(
                'sample-semrush-refdomains.csv',
                'Domain,Domain ascore,Backlinks,First seen,Last seen,Status\nwikipedia.org,92,4,2025-02-14,2025-11-20,New\ntripadvisor.com,89,12,2024-06-01,2025-11-18,Active\nwikivoyage.org,74,2,2025-04-10,2025-11-12,New\nexample.com,34,3,2024-03-01,2025-08-09,Lost\nspam-casino-site.xyz,45,10,2025-01-05,2025-05-01,Active\nlow-score-blog.com,5,2,2025-01-12,2025-11-01,Active'
              )
            }
            className="flex w-full items-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-left text-xs text-slate-200 hover:bg-navy-800"
          >
            <FileDown className="h-3.5 w-3.5 text-sky-300" />
            Sample Step 2 Ref Domains CSV
          </button>
          <button
            type="button"
            onClick={() =>
              downloadCsvTemplate(
                'sample-ai-visibility.csv',
                'Prompt,Topic,Platform,Mentioned,Sentiment,Mentions,Cited URL\nBest extended stay hotel in Westchase Houston,Extended Stay & Kitchenette Suites,ChatGPT,Yes,72,2,https://www.marriott.com/houwt\nHotels with complimentary breakfast in Houston,Complimentary Breakfast & Amenities,Perplexity,Yes,65,2,https://www.tripadvisor.com/houwt\nPet friendly hotels near Westheimer Rd,Pet-Friendly Policies & Fees,Gemini,Yes,60,1,https://www.expedia.com/houwt\nBusiness hotels near Westchase district,Business Travel & Proximity,Google AI Overviews,No,50,0,https://www.booking.com/city/us/houston'
              )
            }
            className="flex w-full items-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-left text-xs text-slate-200 hover:bg-navy-800"
          >
            <FileDown className="h-3.5 w-3.5 text-sky-300" />
            Sample Step 3 AI Visibility CSV
          </button>
        </div>

        {/* Last Run Log */}
        <div className="mt-6 border-t border-slate-700/70 pt-5">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            Last Run Log
          </p>
          {logs.length === 0 ? (
            <p className="mt-2 text-xs text-slate-400">No pipeline tasks run yet.</p>
          ) : (
            <ul className="mt-2 space-y-2 text-xs">
              {logs.map((log, i) => (
                <li key={`${log.timestamp}-${i}`} className="rounded-lg bg-navy-800/80 p-2.5">
                  <div className="flex items-center justify-between text-[11px] text-sky-300">
                    <span className="font-semibold">{log.step}</span>
                    <span>{log.timestamp}</span>
                  </div>
                  <p className="mt-0.5 truncate font-medium text-white">{log.filename}</p>
                  <p className="mt-0.5 text-[11px] text-slate-300">{log.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      {/* Main 4-Step Pipeline Console */}
      <main className="flex-1 p-6 md:p-10">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-700">
                <Layers className="h-4 w-4" />
                Tasks Suite — 4-Step Deterministic Pipeline
              </div>
              <h1 className="mt-1 text-2xl font-bold text-navy-800">
                {activePropertyName || 'Select a Property to Begin'}
              </h1>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs">
              <span className="text-slate-500">Pipeline Data Status: </span>
              <span className="font-semibold text-navy-800">
                {[step1Summary, step2Summary, step3Summary].filter(Boolean).length} / 3 Uploaded
              </span>
              <span className="ml-1 text-slate-400">(Demo fills un-uploaded steps)</span>
            </div>
          </div>

          <PositionsTaskRow
            propertyName={activePropertyName}
            onComplete={setStep1Summary}
            onLog={addLog}
          />

          <RefDomainsTaskRow
            propertyName={activePropertyName}
            onComplete={setStep2Summary}
            onLog={addLog}
          />

          <AiVisibilityTaskRow
            propertyName={activePropertyName}
            onComplete={setStep3Summary}
            onLog={addLog}
          />

          <FinalReportTaskRow payload={combinedPayload} onLog={addLog} />
        </div>
      </main>
    </div>
  );
}
