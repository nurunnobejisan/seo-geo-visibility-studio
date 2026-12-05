'use client';

import React, { useState } from 'react';
import { Check, FileText, Image as ImageIcon, Loader2, RefreshCw, ZoomIn, X } from 'lucide-react';
import type { AiVisibilitySummary } from '@/tasks/ai-visibility/transformer';

export interface UploadedAiPreviewItem {
  name: string;
  type: string;
  previewUrl?: string;
}

export function AiMediaInspector({
  items,
  summary,
  extractedTextPreview,
  onSaveSummary,
}: {
  items: UploadedAiPreviewItem[];
  summary: AiVisibilitySummary;
  extractedTextPreview?: string;
  onSaveSummary: (updated: AiVisibilitySummary) => Promise<void>;
}) {
  const [visibilityPct, setVisibilityPct] = useState(String(summary.visibilityScorePct));
  const [sentiment, setSentiment] = useState(
    summary.brandSentimentScore !== null ? String(summary.brandSentimentScore) : ''
  );
  const [mentions, setMentions] = useState(String(summary.brandMentions));
  const [pagesCited, setPagesCited] = useState(String(summary.pagesCited));
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [zoomUrl, setZoomUrl] = useState<string | null>(null);

  // Keep local inputs synced when a new file is uploaded
  React.useEffect(() => {
    setVisibilityPct(String(summary.visibilityScorePct));
    setSentiment(
      summary.brandSentimentScore !== null ? String(summary.brandSentimentScore) : ''
    );
    setMentions(String(summary.brandMentions));
    setPagesCited(String(summary.pagesCited));
  }, [summary]);

  const hasMedia = items.some(
    (i) => i.type.startsWith('image/') || i.name.toLowerCase().endsWith('.pdf')
  );
  if (!hasMedia) return null;

  async function handleApplyEdits() {
    setSaving(true);
    setSavedToast(false);
    try {
      const updated: AiVisibilitySummary = {
        ...summary,
        visibilityScorePct: Number(visibilityPct) || 0,
        brandSentimentScore: sentiment.trim() ? Number(sentiment) : null,
        brandMentions: Number(mentions) || 0,
        pagesCited: Number(pagesCited) || 0,
      };
      await onSaveSummary(updated);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="mb-8 rounded-2xl border-2 border-purple-200/80 bg-purple-50/40 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-purple-600">
              Step 03 Inspector
            </span>
            <h3 className="font-display text-base font-bold text-slate-900">
              Uploaded PDF / Screenshot Preview &amp; Metric Verification
            </h3>
          </div>
          <span className="rounded-full border border-purple-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-purple-700">
            {items.length} File{items.length > 1 ? 's' : ''} Loaded
          </span>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Left: Uploaded Screenshot Thumbnails & PDF Badges */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-700">Uploaded Visual Sources</p>
            <div className="grid grid-cols-2 gap-3">
              {items.map((item, idx) => (
                <div
                  key={`${item.name}-${idx}`}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                >
                  {item.previewUrl ? (
                    <button
                      type="button"
                      onClick={() => setZoomUrl(item.previewUrl!)}
                      className="group relative block h-32 w-full bg-slate-100"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.previewUrl}
                        alt={item.name}
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                      <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-slate-900/80 px-2 py-1 text-[10px] font-semibold text-white">
                        <ZoomIn className="h-3 w-3" /> Zoom
                      </span>
                    </button>
                  ) : (
                    <div className="flex h-32 flex-col items-center justify-center bg-slate-50 text-slate-500">
                      {item.name.toLowerCase().endsWith('.pdf') ? (
                        <FileText className="h-8 w-8 text-rose-500" />
                      ) : (
                        <ImageIcon className="h-8 w-8 text-purple-500" />
                      )}
                      <span className="mt-1.5 text-[11px] font-semibold uppercase">
                        {item.name.split('.').pop()}
                      </span>
                    </div>
                  )}
                  <div className="truncate border-t border-slate-100 px-2.5 py-1.5 text-[11px] font-medium text-slate-700">
                    {item.name}
                  </div>
                </div>
              ))}
            </div>

            {extractedTextPreview && (
              <details className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                <summary className="cursor-pointer font-semibold text-slate-700">
                  View OCR / PDF Extracted Text
                </summary>
                <pre className="mt-2 max-h-36 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] text-slate-500">
                  {extractedTextPreview}
                </pre>
              </details>
            )}
          </div>

          {/* Right: Verify & Confirm Extracted Slide 4 KPIs */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-bold text-slate-900">
              Confirm or Adjust Extracted Slide 4 KPIs
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Verify numbers directly against your uploaded screenshot/PDF before rebuilding the
              workbook and 6-slide deck.
            </p>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  Visibility Score (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={visibilityPct}
                  onChange={(e) => setVisibilityPct(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  Brand Sentiment (0–100)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={sentiment}
                  placeholder="Blank if not shown"
                  onChange={(e) => setSentiment(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  Brand Mentions
                </label>
                <input
                  type="number"
                  value={mentions}
                  onChange={(e) => setMentions(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  Pages Cited (Unique URLs)
                </label>
                <input
                  type="number"
                  value={pagesCited}
                  onChange={(e) => setPagesCited(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <span className="text-[11px] text-slate-400">
                Cited domains found: {summary.top10CitedDomains.length} • Topics:{' '}
                {summary.topicScores.length}
              </span>
              <button
                type="button"
                onClick={handleApplyEdits}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 font-display text-xs font-bold text-brand hover:bg-slate-800 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : savedToast ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                {savedToast ? 'Workbook Updated!' : 'Apply & Rebuild .xlsx'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox for full screenshot inspection */}
      {zoomUrl && (
        <div
          onClick={() => setZoomUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-6 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setZoomUrl(null)}
            className="absolute top-5 right-5 rounded-full bg-white p-2 text-slate-800 shadow"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={zoomUrl}
            alt="Zoomed screenshot"
            className="max-h-[90vh] max-w-[92vw] rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
