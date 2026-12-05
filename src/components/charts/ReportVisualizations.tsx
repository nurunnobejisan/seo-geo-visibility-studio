'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const SOV_COLORS = ['#1B365D', '#2B6CB0', '#4299E1', '#90CDF4', '#CBD5E0', '#A0AEC0'];

export function BacklinkGrowthChart({
  startBacklinks,
  endBacklinks,
  startRefDomains,
  endRefDomains,
}: {
  startBacklinks: number | null;
  endBacklinks: number | null;
  startRefDomains: number | null;
  endRefDomains: number;
}) {
  const data = [
    {
      metric: 'Backlinks',
      Start: startBacklinks ?? 0,
      End: endBacklinks ?? 0,
    },
    {
      metric: 'Referring Domains',
      Start: startRefDomains ?? 0,
      End: endRefDomains,
    },
  ];

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#4A5568' }} />
          <YAxis tick={{ fontSize: 12, fill: '#4A5568' }} />
          <Tooltip />
          <Bar dataKey="Start" fill="#A0AEC0" radius={[4, 4, 0, 0]} />
          <Bar dataKey="End" fill="#1B365D" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SentimentGauge({ score }: { score: number | null }) {
  const safeScore = score ?? 50;
  const pct = Math.max(0, Math.min(100, safeScore));
  const statusLabel =
    score === null
      ? 'Not Measured'
      : score > 55
        ? 'Positive Brand Sentiment'
        : score >= 45
          ? 'Factual Neutral Baseline'
          : 'Needs Sentiment Recovery';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>0 (Negative)</span>
        <span className="font-semibold text-navy-800">50 = Factual Neutral</span>
        <span>100 (Positive)</span>
      </div>
      <div className="relative mt-3 h-4 w-full overflow-hidden rounded-full bg-gradient-to-r from-rose-200 via-amber-100 to-emerald-200">
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-slate-700"
          style={{ left: '50%' }}
          title="50 Neutral Baseline"
        />
        <div
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-navy-800 shadow"
          style={{ left: `${pct}%` }}
        />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-lg font-bold text-navy-800">
          {score !== null ? `${score} / 100` : '—'}
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
          {statusLabel}
        </span>
      </div>
    </div>
  );
}

export function ShareOfVoiceDonut({
  entries,
}: {
  entries: Array<{ hotelName: string; sovPct: number; isClient: boolean }>;
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={entries}
            dataKey="sovPct"
            nameKey="hotelName"
            innerRadius={56}
            outerRadius={88}
            paddingAngle={2}
          >
            {entries.map((entry, idx) => (
              <Cell
                key={entry.hotelName}
                fill={entry.isClient ? '#1B365D' : SOV_COLORS[(idx % (SOV_COLORS.length - 1)) + 1]}
              />
            ))}
          </Pie>
          <Tooltip formatter={(v: number) => `${v.toFixed(1)}%`} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TopicVisibilityBarChart({
  topics,
}: {
  topics: Array<{ topic: string; visibilityPct: number }>;
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={topics}
          layout="vertical"
          margin={{ top: 10, right: 24, left: 20, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: '#4A5568' }} />
          <YAxis
            type="category"
            dataKey="topic"
            width={185}
            tick={{ fontSize: 11, fill: '#1A202C' }}
          />
          <Tooltip formatter={(v: number) => `${v}%`} />
          <ReferenceLine x={30} stroke="#D69E2E" strokeDasharray="4 4" label="30% Target" />
          <Bar dataKey="visibilityPct" radius={[0, 4, 4, 0]}>
            {topics.map((t) => (
              <Cell key={t.topic} fill={t.visibilityPct >= 30 ? '#1B365D' : '#94A3B8'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
