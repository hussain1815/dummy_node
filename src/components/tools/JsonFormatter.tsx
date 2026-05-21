'use client';

import { useState } from 'react';
import { toast } from '@/components/Toast';

const INDENTS = [
  { v: '2', l: '2 spaces' },
  { v: '4', l: '4 spaces' },
  { v: '\t', l: 'Tab' },
];

export function JsonFormatter() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [indent, setIndent] = useState<'2' | '4' | '\t'>('2');
  const [error, setError] = useState<string | null>(null);

  function tryParse(): unknown | null {
    setError(null);
    try {
      return JSON.parse(input);
    } catch (e) {
      setError((e as Error).message);
      return null;
    }
  }

  function format() {
    const v = tryParse();
    if (v === null && error) return;
    setOutput(JSON.stringify(v, null, indent === '\t' ? '\t' : parseInt(indent)));
    toast.success('Formatted');
  }

  function minify() {
    const v = tryParse();
    if (v === null && error) return;
    setOutput(JSON.stringify(v));
    toast.success('Minified');
  }

  function copy() {
    if (!output) return;
    navigator.clipboard.writeText(output).then(() => toast.success('Copied'));
  }

  function download() {
    if (!output) return;
    const blob = new Blob([output], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'formatted.json'; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold">Input</p>
            <button onClick={() => { setInput(''); setOutput(''); setError(null); }} className="text-xs text-brand">Clear</button>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Paste JSON here, e.g. {"a":1,"b":[1,2]}'
            className="input-base w-full h-72 font-mono text-xs resize-y"
            spellCheck={false}
          />
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold">Output</p>
            <div className="flex items-center gap-2">
              <button onClick={copy} disabled={!output} className="text-xs text-brand disabled:opacity-40">Copy</button>
              <button onClick={download} disabled={!output} className="text-xs text-brand disabled:opacity-40">Download</button>
            </div>
          </div>
          <textarea
            value={output}
            readOnly
            placeholder="Formatted output will appear here"
            className="input-base w-full h-72 font-mono text-xs resize-y"
            spellCheck={false}
          />
        </div>
      </div>

      <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2">
          <span className="text-sm" style={{ color: 'rgb(var(--ink-mute))' }}>Indent</span>
          <select value={indent} onChange={(e) => setIndent(e.target.value as '2' | '4' | '\t')} className="input-base">
            {INDENTS.map((i) => <option key={i.v} value={i.v}>{i.l}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={minify} className="btn-ghost">Minify</button>
          <button onClick={format} className="btn-brand">Format</button>
        </div>
      </div>

      {error && (
        <div className="card p-4 border" style={{ borderColor: '#ef4444', background: 'rgba(239,68,68,0.05)' }}>
          <p className="text-sm font-semibold text-red-600">Invalid JSON</p>
          <p className="text-xs mt-1 font-mono" style={{ color: 'rgb(var(--ink-soft))' }}>{error}</p>
        </div>
      )}
    </div>
  );
}
