'use client';

import { useState } from 'react';
import { toast } from '@/components/Toast';

const DIALECTS = [
  { v: 'sql',         l: 'Standard SQL' },
  { v: 'mysql',       l: 'MySQL' },
  { v: 'postgresql',  l: 'PostgreSQL' },
  { v: 'sqlite',      l: 'SQLite' },
  { v: 'mariadb',     l: 'MariaDB' },
  { v: 'bigquery',    l: 'BigQuery' },
  { v: 'redshift',    l: 'Redshift' },
  { v: 'snowflake',   l: 'Snowflake' },
  { v: 'spark',       l: 'Spark SQL' },
  { v: 'tsql',        l: 'T-SQL (MSSQL)' },
  { v: 'plsql',       l: 'PL/SQL (Oracle)' },
];

const SAMPLE = `select u.id, u.name, count(o.id) as orders from users u left join orders o on o.user_id = u.id where u.created_at > '2024-01-01' group by u.id, u.name order by orders desc limit 50;`;

export function SqlFormatter() {
  const [src, setSrc] = useState(SAMPLE);
  const [out, setOut] = useState('');
  const [dialect, setDialect] = useState('sql');
  const [tab, setTab] = useState('2');
  const [keywordCase, setKeywordCase] = useState<'upper' | 'lower' | 'preserve'>('upper');
  const [err, setErr] = useState<string | null>(null);

  async function run() {
    try {
      setErr(null);
      const { format } = await import('sql-formatter');
      // Cast dialect to any to avoid union typing complexity
      const formatted = format(src, {
        language: dialect as 'sql',
        tabWidth: parseInt(tab),
        keywordCase,
      });
      setOut(formatted);
      toast.success('Formatted');
    } catch (e) {
      setErr((e as Error).message || 'Format failed');
    }
  }

  function minify() {
    setOut(src.replace(/\s+/g, ' ').replace(/\s*([,()])\s*/g, '$1').trim());
    toast.success('Minified');
  }

  function copy() {
    if (!out) return;
    navigator.clipboard.writeText(out).then(() => toast.success('Copied'));
  }

  function download() {
    if (!out) return;
    const blob = new Blob([out], { type: 'text/plain' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u; a.download = 'query.sql'; a.click();
    URL.revokeObjectURL(u);
  }

  return (
    <div className="space-y-5">
      <div className="card p-4 flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: 'rgb(var(--ink-mute))' }}>Dialect</span>
          <select value={dialect} onChange={(e) => setDialect(e.target.value)} className="input-base">
            {DIALECTS.map((d) => <option key={d.v} value={d.v}>{d.l}</option>)}
          </select>
        </div>
        <div className="inline-flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: 'rgb(var(--ink-mute))' }}>Tab</span>
          <select value={tab} onChange={(e) => setTab(e.target.value)} className="input-base">
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
          </select>
        </div>
        <div className="inline-flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: 'rgb(var(--ink-mute))' }}>Keywords</span>
          <select value={keywordCase} onChange={(e) => setKeywordCase(e.target.value as 'upper' | 'lower' | 'preserve')} className="input-base">
            <option value="upper">UPPERCASE</option>
            <option value="lower">lowercase</option>
            <option value="preserve">preserve</option>
          </select>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={minify} className="btn-ghost text-sm">Minify</button>
          <button onClick={run} className="btn-brand text-sm">Format</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-4">
          <p className="text-sm font-semibold mb-3">Source</p>
          <textarea value={src} onChange={(e) => setSrc(e.target.value)} className="input-base w-full h-80 font-mono text-xs resize-y" spellCheck={false} />
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold">Output</p>
            <div className="flex items-center gap-2">
              <button onClick={copy} disabled={!out} className="text-xs text-brand disabled:opacity-40">Copy</button>
              <button onClick={download} disabled={!out} className="text-xs text-brand disabled:opacity-40">Download</button>
            </div>
          </div>
          <textarea value={out} readOnly className="input-base w-full h-80 font-mono text-xs resize-y" spellCheck={false} />
        </div>
      </div>

      {err && (
        <div className="card p-4 border" style={{ borderColor: '#ef4444', background: 'rgba(239,68,68,0.05)' }}>
          <p className="text-sm font-semibold text-red-600">Error</p>
          <p className="text-xs mt-1 font-mono" style={{ color: 'rgb(var(--ink-soft))' }}>{err}</p>
        </div>
      )}
    </div>
  );
}
