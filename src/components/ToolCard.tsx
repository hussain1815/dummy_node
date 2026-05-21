import Link from 'next/link';
import type { ToolMeta } from '@/lib/tools';

const STATUS_LABEL: Record<ToolMeta['status'], string> = {
  live: 'Live',
  beta: 'Beta',
  soon: 'Soon',
};

export function ToolCard({ tool }: { tool: ToolMeta }) {
  return (
    <Link
      href={`/tools/${tool.slug}/`}
      className="card hover-lift block p-5 group"
      aria-label={`Open ${tool.name}`}
    >
      <div className="flex items-center justify-between">
        <span className="chip">{tool.category}</span>
        <span
          className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
          style={{
            background: tool.status === 'live' ? 'rgba(16,185,129,0.10)' : tool.status === 'beta' ? 'rgba(245,158,11,0.10)' : 'rgba(100,116,139,0.10)',
            color:      tool.status === 'live' ? '#059669'              : tool.status === 'beta' ? '#b45309'              : '#475569',
          }}
        >
          {STATUS_LABEL[tool.status]}
        </span>
      </div>
      <h3 className="mt-4 text-lg font-semibold tracking-tight group-hover:text-brand transition-colors">{tool.name}</h3>
      <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'rgb(var(--ink-mute))' }}>
        {tool.tagline}
      </p>
      <div className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand">
        Open
        <svg className="w-4 h-4 transition-transform group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 5l7 7-7 7" />
        </svg>
      </div>
    </Link>
  );
}
