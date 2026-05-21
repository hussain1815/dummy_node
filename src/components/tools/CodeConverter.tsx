'use client';

import { useState } from 'react';
import { convertCode, LANGS, SAMPLES, type Lang } from '@/lib/codeConvert';
import { toast } from '@/components/Toast';

export function CodeConverter() {
  const [from, setFrom] = useState<Lang>('js');
  const [to,   setTo]   = useState<Lang>('py');
  const [src,  setSrc]  = useState(SAMPLES.js ?? '');
  const [out,  setOut]  = useState('');

  function swap() {
    setFrom(to); setTo(from);
    setSrc(SAMPLES[to] ?? src);
    setOut('');
  }

  function loadSample() {
    setSrc(SAMPLES[from] ?? '');
    setOut('');
  }

  function run() {
    setOut(convertCode(src, from, to));
    toast.success('Converted');
  }

  function copy() {
    if (!out) return;
    navigator.clipboard.writeText(out).then(() => toast.success('Copied'));
  }

  return (
    <div className="space-y-5">
      <div className="card p-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: 'rgb(var(--ink-mute))' }}>From</span>
          <select value={from} onChange={(e) => setFrom(e.target.value as Lang)} className="input-base">
            {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
        </div>
        <button onClick={swap} className="btn-ghost px-2 py-1.5" aria-label="Swap languages" title="Swap">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12l-4-4M16 17H4l4 4" />
          </svg>
        </button>
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: 'rgb(var(--ink-mute))' }}>To</span>
          <select value={to} onChange={(e) => setTo(e.target.value as Lang)} className="input-base">
            {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={loadSample} className="btn-ghost text-xs px-3 py-1.5">Load sample</button>
          <button onClick={run} className="btn-brand text-sm">Convert</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-4">
          <p className="text-sm font-semibold mb-3">Source — {LANGS.find((l) => l.id === from)?.label}</p>
          <textarea value={src} onChange={(e) => setSrc(e.target.value)} className="input-base w-full h-80 font-mono text-xs resize-y" spellCheck={false} />
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold">Output — {LANGS.find((l) => l.id === to)?.label}</p>
            <button onClick={copy} disabled={!out} className="text-xs text-brand disabled:opacity-40">Copy</button>
          </div>
          <textarea value={out} readOnly className="input-base w-full h-80 font-mono text-xs resize-y" spellCheck={false} />
        </div>
      </div>

      <div className="card p-4 text-xs leading-relaxed" style={{ color: 'rgb(var(--ink-mute))' }}>
        <p>
          <span className="font-semibold" style={{ color: 'rgb(var(--ink-soft))' }}>Note:</span> conversion is rule-based and works through a JavaScript-shaped intermediate form. Library calls, async semantics, type systems, and language idioms differ — always review the output. Best results are between syntactically close languages (JS ↔ TS, JS ↔ Python).
        </p>
      </div>
    </div>
  );
}
