'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  Globe,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import type { Slide2KeywordSummary } from '@/tasks/semrush-positions/transformer';
import type {
  LastSeenFallbackMode,
  Slide3BacklinkSummary,
} from '@/tasks/semrush-refdomains/transformer';
import type { AiVisibilitySummary } from '@/tasks/ai-visibility/transformer';
import { mergeAiVisibilitySummaries } from '@/tasks/ai-visibility/merge';
import type { FinalSeoGeoPayload } from '@/tasks/final-report/deckBuilder';
import { StudioDropzoneCard } from '@/components/tasks/StudioDropzoneCard';
import {
  AiMediaInspector,
  type SlideImageAssignments,
  type UploadedAiPreviewItem,
} from '@/components/tasks/AiMediaInspector';
import { KeywordRankDistributionBar } from '@/components/charts/ReportVisualizations';
import { InteractiveReportView } from '@/components/report/InteractiveReportView';
import {
  classifySlideSlotFromText,
  compressImageForUpload,
  extractPdfInBrowser,
  imageFileToSlideImage,
  isImageFileClient,
  isPdfFileClient,
  parseJsonResponseSafe,
  slimSpreadsheetIfLarge,
} from '@/lib/clientUpload';

interface TaskLogEntry {
  step: string;
  filename: string;
  timestamp: string;
  detail: string;
}

interface AiApiResponse {
  outputFilename: string;
  summary: AiVisibilitySummary;
  warnings?: string[];
  extractedTextPreview?: string;
  fileBase64: string;
}

function downloadBase64Xlsx(base64: string, filename: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const blob = new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function runBrowserOcrSingleImage(
  file: File,
  onStatus: (msg: string, progressPct: number | null) => void
): Promise<string> {
  if (!isImageFileClient(file)) return '';
  onStatus(`Loading OCR for ${file.name}...`, 10);
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text') {
        const pct = Math.max(15, Math.min(95, Math.round(m.progress * 100)));
        onStatus(`Reading ${file.name}... ${pct}%`, pct);
      }
    },
  });
  try {
    const result = await worker.recognize(file);
    return result.data.text || '';
  } finally {
    await worker.terminate();
  }
}

export default function StudioPage() {
  const [propertyName, setPropertyName] = useState<string>('');

  // Step 1 state
  const [posFile, setPosFile] = useState<File | null>(null);
  const [posLoading, setPosLoading] = useState(false);
  const [posStatusText, setPosStatusText] = useState<string | null>(null);
  const [posResult, setPosResult] = useState<{
    outputFilename: string;
    fileBase64: string;
    summary: Slide2KeywordSummary;
  } | null>(null);

  // Step 2 state
  const [refFile, setRefFile] = useState<File | null>(null);
  const [refLoading, setRefLoading] = useState(false);
  const [refStatusText, setRefStatusText] = useState<string | null>(null);
  const [startBacklinks, setStartBacklinks] = useState('');
  const [startRefDomains, setStartRefDomains] = useState('');
  const [lastSeenFallback, setLastSeenFallback] = useState<LastSeenFallbackMode>('when-empty');
  const [refResult, setRefResult] = useState<{
    outputFilename: string;
    fileBase64: string;
    summary: Slide3BacklinkSummary;
  } | null>(null);

  // Step 3 state
  const [aiFiles, setAiFiles] = useState<File[]>([]);
  const [aiPreviewItems, setAiPreviewItems] = useState<UploadedAiPreviewItem[]>([]);
  const [selectedSlideImages, setSelectedSlideImages] = useState<SlideImageAssignments>({
    slide4: null,
    slide5: null,
    slide6: null,
  });
  const [aiPartials, setAiPartials] = useState<AiVisibilitySummary[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiProgressPct, setAiProgressPct] = useState<number | null>(null);
  const [aiStatusText, setAiStatusText] = useState<string | null>(null);
  const [aiExtractedText, setAiExtractedText] = useState<string>('');
  const [aiResult, setAiResult] = useState<{
    outputFilename: string;
    fileBase64: string;
    summary: AiVisibilitySummary;
  } | null>(null);

  // Step 4 & Global UI state
  const [deckLoading, setDeckLoading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [copiedCopy, setCopiedCopy] = useState(false);
  const [logs, setLogs] = useState<TaskLogEntry[]>([]);

  const activePropertyName = propertyName.trim();

  const resolveSlideImage = useMemo(() => {
    const pick = (id: string | null) => {
      if (!id) return null;
      const match = aiPreviewItems.find((p) => p.id === id);
      if (!match?.previewUrl) return null;
      return {
        dataUrl: match.previewUrl,
        width: match.width,
        height: match.height,
      };
    };
    return {
      slide4Image: pick(selectedSlideImages.slide4),
      slide5Image: pick(selectedSlideImages.slide5),
      slide6Image: pick(selectedSlideImages.slide6),
    };
  }, [aiPreviewItems, selectedSlideImages]);

  const combinedPayload: FinalSeoGeoPayload = useMemo(
    () => ({
      propertyName: activePropertyName || 'Property Report',
      rankBuckets: posResult?.summary.rankBuckets,
      topKeywords: posResult ? posResult.summary.topKeywords : [],
      backlinks: refResult
        ? refResult.summary
        : {
            propertyName: activePropertyName || 'Property Report',
            projectStartBacklinks: null,
            projectEndBacklinks: null,
            backlinksGain: null,
            projectStartRefDomains: null,
            projectEndRefDomains: 0,
            refDomainsGain: null,
            highAuthorityCount20to100: 0,
            topNewReferringDomains: [],
            topLostReferringDomains2025: [],
            progressAnalysisText:
              'Upload Step 2 Referring Domains to generate the Slide 3 Progress Analysis narrative.',
            excludedLowAscoreCount: 0,
            excludedBadOrDeadCount: 0,
          },
      aiVisibility: aiResult
        ? {
            visibilityScorePct: aiResult.summary.visibilityScorePct,
            brandSentimentScore: aiResult.summary.brandSentimentScore,
            brandMentions: aiResult.summary.brandMentions,
            pagesCited: aiResult.summary.pagesCited,
            slide4Image: resolveSlideImage.slide4Image,
            slide5Image: resolveSlideImage.slide5Image,
            slide6Image: resolveSlideImage.slide6Image,
            shareOfVoice: aiResult.summary.shareOfVoice,
            top10CitedDomains: aiResult.summary.top10CitedDomains,
            topicScores: aiResult.summary.topicScores,
          }
        : {
            visibilityScorePct: 0,
            brandSentimentScore: null,
            brandMentions: 0,
            pagesCited: 0,
            slide4Image: resolveSlideImage.slide4Image,
            slide5Image: resolveSlideImage.slide5Image,
            slide6Image: resolveSlideImage.slide6Image,
            shareOfVoice: [],
            top10CitedDomains: [],
            topicScores: [],
          },
    }),
    [activePropertyName, posResult, refResult, aiResult, resolveSlideImage]
  );

  useEffect(() => {
    if (!posResult && !refResult && !aiResult) return;
    try {
      localStorage.setItem('sgv:studio:latest', JSON.stringify(combinedPayload));
    } catch {
      // Ignore storage quota issues
    }
  }, [combinedPayload, posResult, refResult, aiResult]);

  function addLog(entry: TaskLogEntry) {
    setLogs((prev) => [entry, ...prev].slice(0, 12));
  }

  function clearStep3Media() {
    aiPreviewItems.forEach((p) => {
      if (p.previewUrl && p.previewUrl.startsWith('blob:')) URL.revokeObjectURL(p.previewUrl);
    });
    setAiFiles([]);
    setAiPreviewItems([]);
    setSelectedSlideImages({ slide4: null, slide5: null, slide6: null });
    setAiPartials([]);
    setAiResult(null);
    setAiExtractedText('');
    setAiStatusText(null);
    setAiProgressPct(null);
  }

  function handleResetAll() {
    setPosFile(null);
    setPosResult(null);
    setPosStatusText(null);
    setRefFile(null);
    setRefResult(null);
    setRefStatusText(null);
    setStartBacklinks('');
    setStartRefDomains('');
    clearStep3Media();
    setError(null);
    setSuccessMsg(null);
    setWarnings([]);
  }

  async function runStep1Positions(file: File) {
    if (!activePropertyName) {
      setError('Please enter a property name before uploading an Organic Positions file.');
      return;
    }
    setPosFile(file);
    setPosLoading(true);
    setPosStatusText('Optimizing spreadsheet...');
    setError(null);
    setSuccessMsg(null);
    try {
      const prepared = await slimSpreadsheetIfLarge(file);
      setPosStatusText('Cleaning positions & building Excel...');
      const fd = new FormData();
      fd.append('propertyName', activePropertyName);
      fd.append('file', prepared);
      const res = await fetch('/api/tasks/semrush-positions', { method: 'POST', body: fd });
      const data = await parseJsonResponseSafe<{
        outputFilename: string;
        fileBase64: string;
        summary: Slide2KeywordSummary;
        warnings?: string[];
      }>(res, 'Failed to process Organic Positions.');
      setPosResult(data);
      if (data.warnings?.length) setWarnings(data.warnings);
      setSuccessMsg(
        `Generated "${data.outputFilename}" (${data.summary.topKeywords.length} Slide 2 picks).`
      );
      addLog({
        step: 'Step 01 • Organic Positions',
        filename: data.outputFilename,
        timestamp: new Date().toLocaleTimeString(),
        detail: `${data.summary.improvedKeywordsCount} improved / ${data.summary.totalTrackedKeywords} total keywords`,
      });
    } catch (err) {
      setPosFile(null);
      setError(err instanceof Error ? err.message : 'Step 1 upload failed.');
    } finally {
      setPosLoading(false);
      setPosStatusText(null);
    }
  }

  async function runStep2RefDomains(file: File) {
    if (!activePropertyName) {
      setError('Please enter a property name before uploading a Referring Domains file.');
      return;
    }
    setRefFile(file);
    setRefLoading(true);
    setRefStatusText('Filtering ascore > 6...');
    setError(null);
    setSuccessMsg(null);
    try {
      const prepared = await slimSpreadsheetIfLarge(file);
      setRefStatusText('Crawling live domains & brand safety...');
      const fd = new FormData();
      fd.append('propertyName', activePropertyName);
      fd.append('file', prepared);
      if (startBacklinks.trim()) fd.append('startBacklinks', startBacklinks.trim());
      if (startRefDomains.trim()) fd.append('startRefDomains', startRefDomains.trim());
      fd.append('lastSeenFallback', lastSeenFallback);
      const res = await fetch('/api/tasks/semrush-refdomains', { method: 'POST', body: fd });
      const data = await parseJsonResponseSafe<{
        outputFilename: string;
        fileBase64: string;
        summary: Slide3BacklinkSummary;
        warnings?: string[];
      }>(res, 'Failed to process Referring Domains.');
      setRefResult(data);
      if (data.warnings?.length) setWarnings(data.warnings);
      setSuccessMsg(
        `Generated "${data.outputFilename}" (${data.summary.projectEndRefDomains} live brand-safe domains).`
      );
      addLog({
        step: 'Step 02 • Referring Domains',
        filename: data.outputFilename,
        timestamp: new Date().toLocaleTimeString(),
        detail: `${data.summary.projectEndRefDomains} live (AS > 6) • ${data.summary.highAuthorityCount20to100} AS 20–100`,
      });
    } catch (err) {
      setRefFile(null);
      setError(err instanceof Error ? err.message : 'Step 2 upload failed.');
    } finally {
      setRefLoading(false);
      setRefStatusText(null);
    }
  }

  async function processStep3Files(incomingFiles: File[], appendMode = false) {
    if (!activePropertyName) {
      setError('Please enter a property name before uploading AI Visibility files.');
      return;
    }
    if (incomingFiles.length === 0) return;

    // Dedupe by filename + size to prevent accidental duplicate uploads/screenshots.
    const existingKeys = new Set((appendMode ? aiFiles : []).map((f) => `${f.name.toLowerCase()}::${f.size}`));
    const dedupedIncoming: File[] = [];
    for (const f of incomingFiles) {
      const key = `${f.name.toLowerCase()}::${f.size}`;
      if (existingKeys.has(key)) continue;
      existingKeys.add(key);
      dedupedIncoming.push(f);
    }
    if (dedupedIncoming.length === 0) {
      setError('This file was already uploaded. Skipped duplicate screenshot/PDF.');
      return;
    }

    if (!appendMode) {
      aiPreviewItems.forEach((p) => {
        if (p.previewUrl && p.previewUrl.startsWith('blob:')) URL.revokeObjectURL(p.previewUrl);
      });
    }

    const newPreviews: UploadedAiPreviewItem[] = dedupedIncoming.map((f, idx) => ({
      id: `${Date.now()}-${idx}-${f.name}`,
      name: f.name,
      type: f.type || 'application/octet-stream',
      previewUrl: isImageFileClient(f) ? URL.createObjectURL(f) : undefined,
    }));

    const nextFiles = appendMode ? [...aiFiles, ...dedupedIncoming] : dedupedIncoming;
    const nextPreviews = appendMode ? [...aiPreviewItems, ...newPreviews] : newPreviews;

    setAiFiles(nextFiles);
    setAiPreviewItems(nextPreviews);
    setAiLoading(true);
    setAiProgressPct(5);
    setAiStatusText('Preparing upload...');
    setError(null);
    setSuccessMsg(null);

    try {
      const collectedPartials: AiVisibilitySummary[] = appendMode ? [...aiPartials] : [];
      const collectedWarnings: string[] = [];
      const collectedTexts: string[] = appendMode && aiExtractedText ? [aiExtractedText] : [];
      let latestResponse: AiApiResponse | null = null;
      const updatedPreviews = [...nextPreviews];
      const basePreviewOffset = appendMode ? aiPreviewItems.length : 0;
      const nextAssignments: SlideImageAssignments = appendMode
        ? { ...selectedSlideImages }
        : { slide4: null, slide5: null, slide6: null };
      const capturedCandidates: Array<{ id: string; suggestedSlide?: 4 | 5 | 6 }> = [];

      const assignCandidate = (id: string, suggestedSlide?: 4 | 5 | 6) => {
        capturedCandidates.push({ id, suggestedSlide });
      };

      for (let i = 0; i < dedupedIncoming.length; i++) {
        const rawFile = dedupedIncoming[i];
        const stepTag = dedupedIncoming.length > 1 ? `(${i + 1}/${dedupedIncoming.length}) ` : '';

        // Path A: PDF (any size, including 30+ MB) -> deduplicate pages, extract text + crisp Slide 4 image in browser
        if (isPdfFileClient(rawFile)) {
          const { extractedText, uniqueImages, skippedDuplicatePages } =
            await extractPdfInBrowser(rawFile, (m, pct) => {
              setAiStatusText(`${stepTag}${m}`);
              if (pct !== null) {
                setAiProgressPct(Math.round(((i + pct / 100) / dedupedIncoming.length) * 88));
              }
            });

          if (skippedDuplicatePages > 0) {
            collectedWarnings.push(
              `Excluded ${skippedDuplicatePages} duplicate page(s) inside "${rawFile.name}".`
            );
          }

          if (uniqueImages.length > 0) {
            const primary = uniqueImages[0];
            const targetIdx = basePreviewOffset + i;
            updatedPreviews[targetIdx] = {
              ...updatedPreviews[targetIdx],
              name: primary.label,
              previewUrl: primary.dataUrl,
              width: primary.width,
              height: primary.height,
            };
            assignCandidate(updatedPreviews[targetIdx].id, primary.suggestedSlide);
            // Add any additional unique PDF pages/sections so Slides 4, 5, and 6 can each get their own cropped screenshot
            uniqueImages.slice(1).forEach((extraImg, extraIdx) => {
              const extraId = `${Date.now()}-pdf-${i}-${extraIdx}`;
              updatedPreviews.push({
                id: extraId,
                name: extraImg.label,
                type: 'image/jpeg',
                previewUrl: extraImg.dataUrl,
                width: extraImg.width,
                height: extraImg.height,
              });
              assignCandidate(extraId, extraImg.suggestedSlide);
            });
            setAiPreviewItems([...updatedPreviews]);
          }

          setAiStatusText(`${stepTag}Parsing PDF metrics & generating Excel...`);
          setAiProgressPct(Math.round(((i + 0.9) / dedupedIncoming.length) * 92));

          const res = await fetch('/api/tasks/ai-visibility', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              propertyName: activePropertyName,
              extractedText,
              filename: rawFile.name,
            }),
          });
          const data = await parseJsonResponseSafe<AiApiResponse>(
            res,
            `Failed to process PDF "${rawFile.name}".`
          );

          latestResponse = data;
          collectedPartials.push(data.summary);
          if (data.warnings?.length) collectedWarnings.push(...data.warnings);
          if (data.extractedTextPreview?.trim()) {
            collectedTexts.push(`[${rawFile.name}]\n${data.extractedTextPreview.trim()}`);
          }
          continue;
        }

        // Path B: Screenshot / Image -> OCR on full-res image, capture framed dataUrl for Slide 4, then compress before upload
        let ocrText = '';
        if (isImageFileClient(rawFile)) {
          ocrText = await runBrowserOcrSingleImage(rawFile, (m, pct) => {
            setAiStatusText(`${stepTag}${m}`);
            if (pct !== null) {
              const overall = Math.round(((i + pct / 100) / dedupedIncoming.length) * 80);
              setAiProgressPct(overall);
            }
          });
          const slideImg = await imageFileToSlideImage(rawFile);
          if (slideImg) {
            const targetIdx = basePreviewOffset + i;
            updatedPreviews[targetIdx] = {
              ...updatedPreviews[targetIdx],
              previewUrl: slideImg.dataUrl,
              width: slideImg.width,
              height: slideImg.height,
            };
            assignCandidate(updatedPreviews[targetIdx].id, classifySlideSlotFromText(ocrText));
            setAiPreviewItems([...updatedPreviews]);
          }
        }

        setAiStatusText(`${stepTag}Optimizing ${rawFile.name}...`);
        let uploadFile = rawFile;
        if (isImageFileClient(rawFile)) {
          uploadFile = await compressImageForUpload(rawFile);
        } else {
          uploadFile = await slimSpreadsheetIfLarge(rawFile);
        }

        if (uploadFile.size > 4_200_000) {
          throw new Error(
            `"${rawFile.name}" is ${(uploadFile.size / (1024 * 1024)).toFixed(
              1
            )} MB, which exceeds Vercel's 4.5 MB request limit.`
          );
        }

        setAiStatusText(`${stepTag}Extracting Slides 4–6 metrics...`);
        setAiProgressPct(Math.round(((i + 0.85) / dedupedIncoming.length) * 90));

        const fd = new FormData();
        fd.append('propertyName', activePropertyName);
        fd.append('files', uploadFile);
        fd.append('ocrText', ocrText);

        const res = await fetch('/api/tasks/ai-visibility', { method: 'POST', body: fd });
        const data = await parseJsonResponseSafe<AiApiResponse>(
          res,
          `Failed to process "${rawFile.name}".`
        );

        latestResponse = data;
        collectedPartials.push(data.summary);
        if (data.warnings?.length) collectedWarnings.push(...data.warnings);
        if (data.extractedTextPreview?.trim()) {
          collectedTexts.push(`[${rawFile.name}]\n${data.extractedTextPreview.trim()}`);
        }
      }

      let finalResult = latestResponse!;
      if (collectedPartials.length > 1) {
        setAiStatusText('Merging all files into AI Visibility workbook...');
        setAiProgressPct(95);
        const mergedSummary = mergeAiVisibilitySummaries(activePropertyName, collectedPartials);
        const rebuildRes = await fetch('/api/tasks/ai-visibility', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ summary: mergedSummary }),
        });
        finalResult = await parseJsonResponseSafe<AiApiResponse>(
          rebuildRes,
          'Failed to merge AI Visibility files.'
        );
      }

      // Smartly assign extracted PDF sections & uploaded screenshots across Slides 4, 5, and 6 without duplicating
      if (capturedCandidates.length > 0) {
        const usedIds = new Set<string>(
          [nextAssignments.slide4, nextAssignments.slide5, nextAssignments.slide6].filter(
            (v): v is string => Boolean(v)
          )
        );
        // Pass 1: honor text-based slide classifications first
        for (const c of capturedCandidates) {
          if (!c.suggestedSlide || usedIds.has(c.id)) continue;
          const slotKey = `slide${c.suggestedSlide}` as keyof SlideImageAssignments;
          if (!nextAssignments[slotKey]) {
            nextAssignments[slotKey] = c.id;
            usedIds.add(c.id);
          }
        }
        // Pass 2: assign remaining unique images sequentially into any open slots (4 -> 5 -> 6)
        const slots: Array<keyof SlideImageAssignments> = ['slide4', 'slide5', 'slide6'];
        for (const c of capturedCandidates) {
          if (usedIds.has(c.id)) continue;
          const openSlot = slots.find((s) => !nextAssignments[s]);
          if (!openSlot) break;
          nextAssignments[openSlot] = c.id;
          usedIds.add(c.id);
        }
      }

      setAiProgressPct(100);
      setSelectedSlideImages(nextAssignments);
      setAiPartials(collectedPartials);
      setAiResult({
        outputFilename: finalResult.outputFilename,
        fileBase64: finalResult.fileBase64,
        summary: finalResult.summary,
      });
      setAiExtractedText(collectedTexts.join('\n\n---\n\n'));
      setWarnings(Array.from(new Set(collectedWarnings)));
      setSuccessMsg(
        `Generated "${finalResult.outputFilename}" from ${nextFiles.length} file(s) (Visibility: ${finalResult.summary.visibilityScorePct}%).`
      );
      addLog({
        step: 'Step 03 • AI Visibility',
        filename: finalResult.outputFilename,
        timestamp: new Date().toLocaleTimeString(),
        detail: `${nextFiles.length} file(s) merged • Visibility ${finalResult.summary.visibilityScorePct}% • ${finalResult.summary.brandMentions} mentions`,
      });
    } catch (err) {
      if (!appendMode) {
        clearStep3Media();
      }
      setError(err instanceof Error ? err.message : 'Step 3 upload failed.');
    } finally {
      setAiLoading(false);
      setAiStatusText(null);
      setAiProgressPct(null);
    }
  }

  async function handleRebuildAiMetrics(updatedSummary: AiVisibilitySummary) {
    const res = await fetch('/api/tasks/ai-visibility', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ summary: updatedSummary }),
    });
    const data = await parseJsonResponseSafe<AiApiResponse>(
      res,
      'Failed to rebuild AI Visibility workbook.'
    );
    setAiResult(data);
    setSuccessMsg(`Updated "${data.outputFilename}" with your verified Slides 4–6 metrics.`);
  }

  async function handleExportDeck() {
    if (!activePropertyName) {
      setError('Please enter a property name before generating the Final SEO/GEO Report.');
      return;
    }
    setDeckLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/tasks/final-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(combinedPayload),
      });
      if (!res.ok) {
        const rawText = await res.text();
        let errMsg = 'Failed to generate PowerPoint presentation.';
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
        `${combinedPayload.propertyName} - AI & SEO Visibility Report.pptx`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setSuccessMsg(`Successfully built "${filename}"! Check your downloads.`);
      addLog({
        step: 'Step 04 • 6-Slide Deck',
        filename,
        timestamp: new Date().toLocaleTimeString(),
        detail: 'Exported 6-slide PPTX deliverable',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deck export failed.');
    } finally {
      setDeckLoading(false);
    }
  }

  async function handleCopySlide3() {
    await navigator.clipboard.writeText(combinedPayload.backlinks.progressAnalysisText);
    setCopiedCopy(true);
    setTimeout(() => setCopiedCopy(false), 2000);
  }

  const hasAnyUpload = Boolean(posResult || refResult || aiResult);
  const completedCount = [posResult, refResult, aiResult].filter(Boolean).length;
  const anyLoading = posLoading || refLoading || aiLoading || deckLoading;

  return (
    <div className="min-h-screen bg-[#f8fafc] lg:flex">
      {/* Desktop Sticky Dark Sidebar */}
      <aside className="hidden bg-slate-900 p-6 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-80 lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:border-r lg:border-slate-800">
        <Link href="/" className="group flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand font-display text-sm font-black text-slate-900 shadow-sm transition-transform group-hover:scale-105">
            SGV
          </div>
          <div className="flex flex-col justify-center">
            <span className="font-display text-[15px] font-black uppercase leading-none tracking-wide text-white">
              SEO &amp; GEO
            </span>
            <span className="mt-1 font-display text-[10px] font-medium uppercase tracking-[0.22em] text-brand">
              VISIBILITY STUDIO
            </span>
          </div>
        </Link>

        {/* Property Name Input */}
        <div className="mt-7">
          <label
            htmlFor="property-name-input"
            className="flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-slate-400"
          >
            <Building2 className="h-3.5 w-3.5 text-brand" />
            Property Name
          </label>
          <input
            id="property-name-input"
            type="text"
            value={propertyName}
            onChange={(e) => setPropertyName(e.target.value)}
            placeholder="Enter property name..."
            className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-medium text-white placeholder-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
          {!activePropertyName && (
            <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
              Enter your client property name to name exported Excel &amp; PPTX deliverables.
            </p>
          )}
        </div>

        {/* Last Run Log */}
        <div className="mt-7 flex-1 border-t border-slate-800 pt-5">
          <p className="flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            Last Run Log
          </p>
          {logs.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">No pipeline runs recorded yet.</p>
          ) : (
            <ul className="mt-2.5 space-y-2 text-xs">
              {logs.map((log, i) => (
                <li
                  key={`${log.timestamp}-${i}`}
                  className="rounded-xl border border-slate-800 bg-slate-800/60 p-2.5"
                >
                  <div className="flex items-center justify-between text-[11px] text-brand">
                    <span className="font-semibold">{log.step}</span>
                    <span className="text-slate-400">{log.timestamp}</span>
                  </div>
                  <p className="mt-0.5 truncate font-medium text-white">{log.filename}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{log.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      {/* Main Studio Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Responsive Glassmorphic Top Navbar + Mobile Property Bar */}
        <header className="glass-nav sticky top-0 z-30 border-b border-slate-200/80">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:h-[72px] lg:py-0">
            <div className="flex min-w-0 items-center gap-3">
              <Link href="/" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand font-display text-xs font-black text-slate-900 lg:hidden">
                SGV
              </Link>
              <div className="min-w-0">
                <p className="font-display text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:text-[11px]">
                  Active Property Pipeline
                </p>
                <h1 className="truncate font-display text-base font-extrabold text-slate-900 sm:text-lg">
                  {activePropertyName || 'New SEO / GEO Report'}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {(hasAnyUpload || startBacklinks || startRefDomains || activePropertyName) && (
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Reset Files</span>
                </button>
              )}
            </div>
          </div>

          {/* Mobile/Tablet Quick Property Input */}
          <div className="border-t border-slate-200/70 bg-slate-900 px-4 py-3 sm:px-6 lg:hidden">
            <div className="mx-auto flex max-w-5xl items-center gap-2.5">
              <Building2 className="h-4 w-4 shrink-0 text-brand" />
              <input
                type="text"
                value={propertyName}
                onChange={(e) => setPropertyName(e.target.value)}
                placeholder="Enter property name (required for exports)..."
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-white placeholder-slate-400 focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          {/* Thin Global Activity Bar */}
          {anyLoading && (
            <div className="h-1 w-full overflow-hidden bg-slate-200">
              <div className="animate-progress-indeterminate h-full rounded-full bg-brand" />
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-5xl flex-grow px-4 py-6 sm:px-6 sm:py-8">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-8 md:p-10">
            {/* Header + 4-Step Progress Stepper */}
            <div className="mb-7 space-y-5 border-b border-slate-100 pb-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
                    4-Step SEO &amp; GEO Source Pipeline
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Upload raw Semrush spreadsheets, AI Visibility PDFs, or screenshots (.png / .jpg
                    / any image) to build Excel deliverables and the 6-slide report.
                  </p>
                </div>
                <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-brand/30 bg-brand-50 px-3 py-1 text-xs font-semibold text-slate-800">
                  <Sparkles className="h-3.5 w-3.5 text-brand-dark" />
                  {completedCount} / 3 Sources Ready
                </span>
              </div>

              {/* Visual Pipeline Stepper */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { num: '01', name: 'Positions', done: Boolean(posResult), loading: posLoading },
                  { num: '02', name: 'Ref Domains', done: Boolean(refResult), loading: refLoading },
                  { num: '03', name: 'AI Visibility', done: Boolean(aiResult), loading: aiLoading },
                  { num: '04', name: '6-Slide Deck', done: hasAnyUpload, loading: deckLoading },
                ].map((s) => (
                  <div
                    key={s.num}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs transition ${
                      s.loading
                        ? 'border-brand bg-brand-50/70 text-slate-900'
                        : s.done
                          ? 'border-brand/40 bg-brand-50/50 text-slate-900'
                          : 'border-slate-200/80 bg-slate-50/60 text-slate-500'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-display text-[11px] font-bold ${
                        s.loading
                          ? 'bg-slate-900 text-brand'
                          : s.done
                            ? 'bg-brand text-slate-900'
                            : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {s.loading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : s.done ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        s.num
                      )}
                    </span>
                    <span className="truncate font-semibold">{s.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {error && (
              <div className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-800">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                <div className="text-sm font-medium">{error}</div>
              </div>
            )}

            {successMsg && (
              <div className="mb-6 flex items-start gap-3 rounded-2xl border border-brand/30 bg-brand-50 p-4 text-slate-800">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-dark" />
                <div className="text-sm font-semibold">{successMsg}</div>
              </div>
            )}

            {warnings.length > 0 && (
              <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
                {warnings.map((w) => (
                  <p key={w}>• {w}</p>
                ))}
              </div>
            )}

            {/* Responsive Dropzone Grid (Steps 01, 02, 03) */}
            <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              <StudioDropzoneCard
                stepNumber="01"
                label="Organic Positions"
                subtitle="Semrush keyword ranking export for Slide 2"
                acceptLabel=".xlsx / .csv"
                badgeClassName="bg-emerald-50 text-emerald-600 border border-emerald-100"
                icon={<FileSpreadsheet className="h-7 w-7" />}
                required
                file={posFile}
                loading={posLoading}
                statusText={posStatusText}
                completedFilename={posResult?.outputFilename}
                onSelectFile={runStep1Positions}
                onClear={() => {
                  setPosFile(null);
                  setPosResult(null);
                }}
                onDownloadOutput={
                  posResult
                    ? () => downloadBase64Xlsx(posResult.fileBase64, posResult.outputFilename)
                    : undefined
                }
              />

              <StudioDropzoneCard
                stepNumber="02"
                label="Referring Domains"
                subtitle="Semrush ref domains (ascore > 6 + live crawl)"
                acceptLabel=".xlsx / .csv"
                badgeClassName="bg-blue-50 text-blue-600 border border-blue-100"
                icon={<ShieldCheck className="h-7 w-7" />}
                required
                file={refFile}
                loading={refLoading}
                statusText={refStatusText}
                completedFilename={refResult?.outputFilename}
                onSelectFile={runStep2RefDomains}
                onClear={() => {
                  setRefFile(null);
                  setRefResult(null);
                }}
                onDownloadOutput={
                  refResult
                    ? () => downloadBase64Xlsx(refResult.fileBase64, refResult.outputFilename)
                    : undefined
                }
              />

              <div className="sm:col-span-2 xl:col-span-1">
                <StudioDropzoneCard
                  stepNumber="03"
                  label="AI Visibility (GEO)"
                  subtitle="Upload Excel, PDF, or 2+ screenshots (auto-compressed & merged)"
                  accept=".xlsx,.xls,.csv,.pdf,image/*"
                  multiple
                  acceptLabel=".xlsx .pdf .png img"
                  badgeClassName="bg-purple-50 text-purple-600 border border-purple-100"
                  icon={<Globe className="h-7 w-7" />}
                  required={false}
                  file={aiFiles[0] ?? null}
                  fileCount={aiFiles.length}
                  loading={aiLoading}
                  progressPct={aiProgressPct}
                  statusText={aiStatusText}
                  completedFilename={aiResult?.outputFilename}
                  onSelectFiles={(files) => processStep3Files(files, aiFiles.length > 0)}
                  onClear={clearStep3Media}
                  onDownloadOutput={
                    aiResult
                      ? () => downloadBase64Xlsx(aiResult.fileBase64, aiResult.outputFilename)
                      : undefined
                  }
                />
              </div>
            </div>

            {/* Side-by-Side Inspector for Step 03 */}
            {aiResult && aiPreviewItems.length > 0 && (
              <AiMediaInspector
                items={aiPreviewItems}
                selectedSlideImages={selectedSlideImages}
                onAssignSlideImage={(slot, id) =>
                  setSelectedSlideImages((prev) => ({ ...prev, [slot]: id }))
                }
                summary={aiResult.summary}
                extractedTextPreview={aiExtractedText}
                addingMore={aiLoading}
                onAddMoreFiles={(moreFiles) => processStep3Files(moreFiles, true)}
                onSaveSummary={handleRebuildAiMetrics}
              />
            )}

            {/* Step 02 Baseline & Live Brand-Safety Strip */}
            <div className="mb-8 rounded-2xl border-2 border-slate-200/80 bg-slate-50/70 p-4 transition-all sm:p-6">
              <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2.5">
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-slate-400">
                    Step 02 Options
                  </span>
                  <h3 className="font-display text-sm font-bold text-slate-900 sm:text-base">
                    Project Start Baselines &amp; Lost Fallback
                  </h3>
                </div>
                <span className="w-fit rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700">
                  ascore &gt; 6 • Fast Live Crawl
                </span>
              </div>
              <p className="mb-4 text-xs text-slate-500">
                Optionally enter Project Start Backlinks and Referring Domains before uploading Step
                02 to auto-calculate Slide 3 gains. Missing baselines stay blank.
              </p>
              <div className="grid gap-3 md:grid-cols-3">
                <input
                  type="number"
                  min={0}
                  value={startBacklinks}
                  onChange={(e) => setStartBacklinks(e.target.value)}
                  placeholder="Start Backlinks (optional)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
                <input
                  type="number"
                  min={0}
                  value={startRefDomains}
                  onChange={(e) => setStartRefDomains(e.target.value)}
                  placeholder="Start Ref Domains (optional)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
                <select
                  value={lastSeenFallback}
                  onChange={(e) => setLastSeenFallback(e.target.value as LastSeenFallbackMode)}
                  title="Lost Referring Domains Last Seen fallback option"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-800 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                >
                  <option value="when-empty">Lost (Need 3): Use Last seen if none found</option>
                  <option value="pad-to-3">Lost (Need 3): Always pad to 3 from Last seen</option>
                  <option value="off">Lost: Explicit Lost status only</option>
                </select>
              </div>
              {refLoading && (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-brand/30 bg-brand-50 px-3.5 py-2 text-xs font-medium text-slate-800">
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand-dark" />
                  Crawling candidate domains concurrently (3s timeout) to verify live HTML &amp;
                  filter parked/spam domains...
                </div>
              )}
            </div>

            {/* Step 04 Dark Action Dock */}
            <div className="flex flex-col items-stretch justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg sm:p-6 lg:flex-row lg:items-center">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={handleExportDeck}
                  disabled={deckLoading}
                  className={`flex items-center justify-center gap-2.5 rounded-xl px-6 py-3.5 font-display text-sm font-bold transition-all duration-300 ${
                    deckLoading
                      ? 'cursor-not-allowed bg-slate-700 text-slate-400'
                      : 'bg-brand text-slate-900 shadow-glow hover:-translate-y-0.5 hover:bg-brand-light active:translate-y-0'
                  }`}
                >
                  {deckLoading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Building 6-Slide Deck...
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-5 w-5" />
                      Generate &amp; Download 6-Slide .pptx
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  disabled={!hasAnyUpload}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-5 py-3.5 font-display text-xs font-bold text-white transition hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Eye className="h-4 w-4" />
                  Live 6-Slide Preview
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-start gap-2 text-xs lg:justify-end">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium ${
                    posResult
                      ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 bg-slate-800 text-slate-400'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      posResult ? 'bg-emerald-400' : 'bg-slate-500'
                    }`}
                  />
                  Step 01 {posResult ? '✓' : 'Pending'}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium ${
                    refResult
                      ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 bg-slate-800 text-slate-400'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      refResult ? 'bg-emerald-400' : 'bg-slate-500'
                    }`}
                  />
                  Step 02 {refResult ? '✓' : 'Pending'}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium ${
                    aiResult
                      ? 'border-purple-500/30 bg-purple-500/15 text-purple-300'
                      : 'border-slate-700 bg-slate-800 text-slate-400'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      aiResult ? 'bg-purple-400' : 'bg-slate-500'
                    }`}
                  />
                  Step 03 {aiResult ? '✓' : 'Pending'}
                </span>
              </div>
            </div>

            {/* Live Pipeline Output Overview */}
            {hasAnyUpload && (
              <div className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-6">
                <div className="flex flex-col justify-between gap-3 border-b border-slate-200/80 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <span className="font-display text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Live Pipeline Output Overview
                    </span>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {combinedPayload.propertyName}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {posResult && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadBase64Xlsx(posResult.fileBase64, posResult.outputFilename)
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <Download className="h-3 w-3" /> Positions .xlsx
                      </button>
                    )}
                    {refResult && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadBase64Xlsx(refResult.fileBase64, refResult.outputFilename)
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        <Download className="h-3 w-3" /> Ref Domains .xlsx
                      </button>
                    )}
                    {aiResult && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadBase64Xlsx(aiResult.fileBase64, aiResult.outputFilename)
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700 hover:bg-purple-100"
                      >
                        <Download className="h-3 w-3" /> AI Metrics .xlsx
                      </button>
                    )}
                  </div>
                </div>

                {/* 4 KPI Cards */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                  <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Top-10 Keywords
                    </div>
                    <div className="mt-1 font-display text-2xl font-extrabold text-emerald-600">
                      {posResult ? posResult.summary.top10KeywordsCount : '—'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      Slide 2 ranking highlights
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Live Ref Domains
                    </div>
                    <div className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                      {refResult ? refResult.summary.projectEndRefDomains : '—'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {refResult
                        ? `${refResult.summary.highAuthorityCount20to100} with AS 20–100`
                        : 'Upload Step 02'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      AI Visibility Score
                    </div>
                    <div className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                      {aiResult ? `${aiResult.summary.visibilityScorePct}%` : '—'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      Target benchmark: &gt;30%
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Brand Sentiment
                    </div>
                    <div className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                      {aiResult && aiResult.summary.brandSentimentScore !== null
                        ? aiResult.summary.brandSentimentScore
                        : '—'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">50 = factual neutral</div>
                  </div>
                </div>

                {posResult && <KeywordRankDistributionBar buckets={posResult.summary.rankBuckets} />}

                {/* Slide 2 & Slide 3 Preview Cards */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {posResult && (
                    <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                      <div className="border-b border-slate-200/80 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-800">
                        Slide 2 • Top Keywords Gained Preview
                      </div>
                      <div className="divide-y divide-slate-100 text-xs">
                        {posResult.summary.topKeywords.slice(0, 6).map((row, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-2 px-4 py-2"
                          >
                            <span className="truncate font-medium text-slate-700">
                              {row.keyword}
                            </span>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                                #{row.ranking}
                              </span>
                              {row.positionGain !== undefined && row.positionGain !== null && (
                                <span
                                  className={`rounded px-2 py-0.5 font-semibold ${
                                    row.positionGain > 0
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {row.positionGain > 0
                                    ? `+${row.positionGain}`
                                    : row.positionGain}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {refResult && (
                    <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-4">
                      <div>
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                          <span className="text-xs font-bold text-slate-800">
                            Slide 3 • Copy-Ready Progress Analysis
                          </span>
                          <button
                            type="button"
                            onClick={handleCopySlide3}
                            className="inline-flex items-center gap-1 rounded-lg border border-brand/40 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-brand-100"
                          >
                            <Copy className="h-3 w-3" />
                            {copiedCopy ? 'Copied!' : 'Copy Narrative'}
                          </button>
                        </div>
                        <p className="mt-3 text-xs leading-relaxed text-slate-600">
                          {refResult.summary.progressAnalysisText}
                        </p>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs">
                        <div>
                          <span className="text-[11px] font-semibold text-emerald-700">
                            Top 3 New Domains
                          </span>
                          <p className="mt-0.5 truncate font-medium text-slate-700">
                            {refResult.summary.topNewReferringDomains.join(', ') || 'None'}
                          </p>
                        </div>
                        <div>
                          <span className="text-[11px] font-semibold text-rose-600">
                            Top 3 Lost (2025)
                          </span>
                          <p className="mt-0.5 truncate font-medium text-slate-700">
                            {refResult.summary.topLostReferringDomains2025.join(', ') || 'None'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Mobile/Tablet Last Run Log */}
            {logs.length > 0 && (
              <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-900 p-4 text-white lg:hidden">
                <p className="flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <Clock className="h-3.5 w-3.5 text-brand" />
                  Last Run Log
                </p>
                <ul className="mt-2.5 space-y-2 text-xs">
                  {logs.map((log, i) => (
                    <li
                      key={`${log.timestamp}-${i}`}
                      className="rounded-xl border border-slate-800 bg-slate-800/60 p-2.5"
                    >
                      <div className="flex items-center justify-between text-[11px] text-brand">
                        <span className="font-semibold">{log.step}</span>
                        <span className="text-slate-400">{log.timestamp}</span>
                      </div>
                      <p className="mt-0.5 truncate font-medium text-white">{log.filename}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{log.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Responsive Live 6-Slide Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-2 backdrop-blur-sm sm:p-4">
          <div className="relative max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-[#f8fafc] p-3 shadow-2xl sm:rounded-3xl sm:p-6">
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              aria-label="Close preview"
              className="no-print sticky top-0 z-10 float-right rounded-full border border-slate-200 bg-white p-2 text-slate-600 shadow hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            <InteractiveReportView payload={combinedPayload} compact />
          </div>
        </div>
      )}
    </div>
  );
}
