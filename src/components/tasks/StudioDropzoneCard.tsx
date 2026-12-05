'use client';

import React, { useRef, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Download,
  Loader2,
  Trash2,
} from 'lucide-react';

function formatFileSize(bytes: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function StudioDropzoneCard({
  stepNumber,
  label,
  subtitle,
  acceptLabel,
  badgeClassName,
  icon,
  required,
  file,
  loading,
  completedFilename,
  onSelectFile,
  onClear,
  onDownloadOutput,
}: {
  stepNumber: string;
  label: string;
  subtitle: string;
  acceptLabel: string;
  badgeClassName: string;
  icon: React.ReactNode;
  required?: boolean;
  file: File | null;
  loading?: boolean;
  completedFilename?: string | null;
  onSelectFile: (file: File) => void;
  onClear: () => void;
  onDownloadOutput?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const isReady = Boolean(completedFilename);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const dropped = e.dataTransfer.files?.[0];
        if (dropped) onSelectFile(dropped);
      }}
      onClick={() => !loading && inputRef.current?.click()}
      className={`group relative flex min-h-[245px] cursor-pointer flex-col justify-between rounded-2xl border-2 p-6 transition-all duration-300 ${
        isReady
          ? 'border-brand bg-brand-50 shadow-md'
          : isDragging
            ? 'scale-[1.02] border-brand bg-brand-50/60 shadow-lg'
            : 'border-dashed border-slate-200 bg-white hover:-translate-y-1 hover:border-brand hover:shadow-card'
      }`}
    >
      {/* Top Header */}
      <div className="mb-3 flex w-full items-center justify-between">
        <span className="font-display text-xs font-bold uppercase tracking-wider text-slate-400">
          Step {stepNumber}
        </span>
        {required ? (
          <span className="rounded-full border border-slate-800 bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
            Core Step
          </span>
        ) : (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
            AI / GEO
          </span>
        )}
      </div>

      {/* Center Drop Target */}
      <div className="my-auto flex flex-col items-center py-2 text-center">
        {loading ? (
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-brand shadow-inner">
            <Loader2 className="h-7 w-7 animate-spin" />
          </div>
        ) : isReady ? (
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-white shadow-inner">
            <CheckCircle2 className="h-7 w-7" />
          </div>
        ) : (
          <div
            className={`mb-3 flex h-14 w-14 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 ${badgeClassName}`}
          >
            {icon}
          </div>
        )}

        <h3 className="font-display mb-1 text-base font-bold text-slate-900">{label}</h3>

        {loading ? (
          <p className="text-xs font-medium text-slate-600">Processing &amp; validating...</p>
        ) : file && isReady ? (
          <div className="mt-1 max-w-full rounded-lg border border-brand/30 bg-white px-3 py-1.5 shadow-sm">
            <p
              className="max-w-[190px] truncate text-xs font-semibold text-slate-800"
              title={completedFilename ?? file.name}
            >
              {completedFilename ?? file.name}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-brand-dark">
              {formatFileSize(file.size)} • Ready
            </p>
          </div>
        ) : (
          <p className="max-w-[210px] text-xs leading-relaxed text-slate-500">{subtitle}</p>
        )}
      </div>

      {/* Footer Actions */}
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
        <span className="rounded border border-slate-200/60 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-400">
          {acceptLabel}
        </span>

        {isReady ? (
          <div className="flex items-center gap-2.5" onClick={(e) => e.stopPropagation()}>
            {onDownloadOutput && (
              <button
                type="button"
                onClick={onDownloadOutput}
                className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-brand hover:bg-slate-800"
              >
                <Download className="h-3 w-3" />
                .xlsx
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (inputRef.current) inputRef.current.value = '';
                onClear();
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 transition-colors hover:text-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        ) : (
          <span className="flex items-center gap-1 font-semibold text-slate-800 transition-all group-hover:translate-x-0.5 group-hover:text-brand-dark">
            Browse <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        disabled={loading}
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) onSelectFile(picked);
        }}
      />
    </div>
  );
}
