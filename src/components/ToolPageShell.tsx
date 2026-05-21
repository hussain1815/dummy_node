import Link from 'next/link';
import type { ToolMeta } from '@/lib/tools';
import { ToastHost } from './Toast';
import { AdSlot } from './AdSlot';

export function ToolPageShell({ tool, children }: { tool: ToolMeta; children: React.ReactNode }) {
  return (
    <>
      <section className="container-page pt-10 pb-6">
        <nav className="text-sm mb-6" aria-label="Breadcrumb" style={{ color: 'rgb(var(--ink-mute))' }}>
          <Link href="/" className="hover:text-brand">Home</Link>
          <span className="mx-1.5">/</span>
          <Link href="/tools/" className="hover:text-brand">Tools</Link>
          <span className="mx-1.5">/</span>
          <span style={{ color: 'rgb(var(--ink-soft))' }}>{tool.name}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-3">
          <span className="chip">{tool.category}</span>
          {tool.status !== 'live' && (
            <span className="chip" style={{ background: tool.status === 'beta' ? 'rgba(245,158,11,0.10)' : 'rgba(100,116,139,0.10)', color: tool.status === 'beta' ? '#b45309' : '#475569', borderColor: 'transparent' }}>
              {tool.status === 'beta' ? 'Beta' : 'Coming soon'}
            </span>
          )}
        </div>
        <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight">{tool.name}</h1>
        <p className="mt-2 max-w-2xl text-base sm:text-lg" style={{ color: 'rgb(var(--ink-mute))' }}>
          {tool.tagline}
        </p>
      </section>

      <section className="container-page pb-12">
        {children}
      </section>

      <section className="container-page pb-12">
        <AdSlot />
      </section>

      <section className="container-page pb-12">
        <h2 className="text-xl font-bold mb-3">About this tool</h2>
        <p className="text-sm leading-relaxed max-w-3xl" style={{ color: 'rgb(var(--ink-soft))' }}>
          {tool.description}
        </p>
      </section>

      <section className="container-page pb-12">
        <AdSlot />
      </section>

      <section className="container-page pb-16">
        <h2 className="text-xl font-bold mb-4">Frequently asked questions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {tool.faq.map(({ q, a }) => (
            <details key={q} className="card p-4 group">
              <summary className="cursor-pointer list-none flex items-center justify-between gap-3">
                <span className="font-semibold text-sm">{q}</span>
                <svg className="w-4 h-4 transition-transform group-open:rotate-180" style={{ color: 'rgb(var(--ink-mute))' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </summary>
              <p className="mt-3 text-sm leading-relaxed" style={{ color: 'rgb(var(--ink-mute))' }}>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <ToastHost />
    </>
  );
}
