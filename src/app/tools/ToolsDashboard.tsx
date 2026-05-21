'use client';

import { useMemo, useState } from 'react';
import { ToolCard } from '@/components/ToolCard';
import { CATEGORIES, TOOLS, type ToolCategory } from '@/lib/tools';

type Filter = 'All' | ToolCategory;

export function ToolsDashboard() {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('All');

  const list = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return TOOLS.filter((t) => {
      if (filter !== 'All' && t.category !== filter) return false;
      if (!ql) return true;
      return (
        t.name.toLowerCase().includes(ql) ||
        t.tagline.toLowerCase().includes(ql) ||
        t.keywords.some((k) => k.includes(ql))
      );
    });
  }, [q, filter]);

  return (
    <>
      <div className="card p-3 sm:p-4 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between mb-6">
        <div className="relative flex-1">
          <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'rgb(var(--ink-mute))' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
          </svg>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search tools…"
            aria-label="Search tools"
            className="input-base w-full pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['All', ...CATEGORIES] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                filter === f ? 'btn-brand py-1.5 px-3' : 'btn-ghost'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <p className="text-sm text-center py-10" style={{ color: 'rgb(var(--ink-mute))' }}>No tools match your search.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((t) => <ToolCard key={t.slug} tool={t} />)}
        </div>
      )}
    </>
  );
}
