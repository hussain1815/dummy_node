'use client';

import { useMemo, useState } from 'react';
import { toast } from '@/components/Toast';

type Case =
  | 'UPPER' | 'lower' | 'Sentence' | 'Title' | 'camel' | 'Pascal'
  | 'snake' | 'CONSTANT' | 'kebab' | 'Train' | 'Dot' | 'Path' | 'Alternating' | 'Inverse';

function words(s: string): string[] {
  return s
    // insert spaces between camelCase / PascalCase
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    // separators → space
    .replace(/[_\-./\\]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function toCase(s: string, kind: Case): string {
  const w = words(s);
  switch (kind) {
    case 'UPPER':       return s.toUpperCase();
    case 'lower':       return s.toLowerCase();
    case 'Sentence': {
      const lower = s.toLowerCase();
      return lower.replace(/(^\s*|[.!?]\s+)([a-z])/g, (_m, p, c) => p + c.toUpperCase());
    }
    case 'Title':       return w.map((x) => x[0].toUpperCase() + x.slice(1).toLowerCase()).join(' ');
    case 'camel':       return w.map((x, i) => i === 0 ? x.toLowerCase() : x[0].toUpperCase() + x.slice(1).toLowerCase()).join('');
    case 'Pascal':      return w.map((x) => x[0].toUpperCase() + x.slice(1).toLowerCase()).join('');
    case 'snake':       return w.map((x) => x.toLowerCase()).join('_');
    case 'CONSTANT':    return w.map((x) => x.toUpperCase()).join('_');
    case 'kebab':       return w.map((x) => x.toLowerCase()).join('-');
    case 'Train':       return w.map((x) => x[0].toUpperCase() + x.slice(1).toLowerCase()).join('-');
    case 'Dot':         return w.map((x) => x.toLowerCase()).join('.');
    case 'Path':        return w.map((x) => x.toLowerCase()).join('/');
    case 'Alternating': return Array.from(s, (c, i) => i % 2 ? c.toUpperCase() : c.toLowerCase()).join('');
    case 'Inverse':     return Array.from(s, (c) => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join('');
  }
}

const PILLS: { id: Case; label: string }[] = [
  { id: 'UPPER',       label: 'UPPER CASE' },
  { id: 'lower',       label: 'lower case' },
  { id: 'Sentence',    label: 'Sentence case' },
  { id: 'Title',       label: 'Title Case' },
  { id: 'camel',       label: 'camelCase' },
  { id: 'Pascal',      label: 'PascalCase' },
  { id: 'snake',       label: 'snake_case' },
  { id: 'CONSTANT',    label: 'CONSTANT_CASE' },
  { id: 'kebab',       label: 'kebab-case' },
  { id: 'Train',       label: 'Train-Case' },
  { id: 'Dot',         label: 'dot.case' },
  { id: 'Path',        label: 'path/case' },
  { id: 'Alternating', label: 'aLtErNaTiNg' },
  { id: 'Inverse',     label: 'iNVERSE' },
];

export function CaseConverter() {
  const [text, setText] = useState('FlowToolkit makes case conversion painless.');
  const [active, setActive] = useState<Case>('camel');

  const output = useMemo(() => toCase(text, active), [text, active]);

  function copy() {
    if (!output) return;
    navigator.clipboard.writeText(output).then(() => toast.success('Copied'));
  }

  return (
    <div className="space-y-5">
      <div className="card p-4">
        <p className="text-sm font-semibold mb-3">Input</p>
        <textarea value={text} onChange={(e) => setText(e.target.value)} className="input-base w-full h-48 resize-y" spellCheck={false} />
      </div>

      <div className="card p-4 flex flex-wrap gap-1.5">
        {PILLS.map((p) => (
          <button key={p.id} onClick={() => setActive(p.id)}
            className={active === p.id ? 'btn-brand text-xs px-3 py-1.5' : 'btn-ghost text-xs px-3 py-1.5'}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="card p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold">Output — <span className="font-mono text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>{PILLS.find((p) => p.id === active)?.label}</span></p>
          <button onClick={copy} disabled={!output} className="text-xs text-brand disabled:opacity-40">Copy</button>
        </div>
        <textarea value={output} readOnly className="input-base w-full h-48 font-mono text-xs resize-y" spellCheck={false} />
      </div>
    </div>
  );
}
