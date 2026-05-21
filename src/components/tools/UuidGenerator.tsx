'use client';

import { useState } from 'react';
import { toast } from '@/components/Toast';

type Version = 'v4' | 'v7' | 'nano';

// UUID v7 — timestamp-ordered (draft RFC). Implemented locally so we don't pull a lib for it.
function uuidV7(): string {
  const buf = new Uint8Array(16);
  crypto.getRandomValues(buf);
  const ts = BigInt(Date.now());
  // 48 bits of unix milliseconds, big-endian
  buf[0] = Number((ts >> 40n) & 0xffn);
  buf[1] = Number((ts >> 32n) & 0xffn);
  buf[2] = Number((ts >> 24n) & 0xffn);
  buf[3] = Number((ts >> 16n) & 0xffn);
  buf[4] = Number((ts >> 8n)  & 0xffn);
  buf[5] = Number(ts          & 0xffn);
  // version 7
  buf[6] = (buf[6] & 0x0f) | 0x70;
  // variant 10
  buf[8] = (buf[8] & 0x3f) | 0x80;
  const hex = Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function nanoId(size = 21): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
  const buf = new Uint8Array(size);
  crypto.getRandomValues(buf);
  let out = '';
  for (let i = 0; i < size; i++) out += alphabet[buf[i] & 63];
  return out;
}

function generate(v: Version, nanoSize: number): string {
  if (v === 'v4')   return crypto.randomUUID();
  if (v === 'v7')   return uuidV7();
  return nanoId(nanoSize);
}

export function UuidGenerator() {
  const [version, setVersion] = useState<Version>('v4');
  const [count, setCount] = useState(10);
  const [nanoSize, setNanoSize] = useState(21);
  const [upper, setUpper] = useState(false);
  const [hyphens, setHyphens] = useState(true);
  const [list, setList] = useState<string[]>(() => Array.from({ length: 10 }, () => generate('v4', 21)));

  function regen() {
    const arr = Array.from({ length: count }, () => generate(version, nanoSize));
    setList(arr.map((s) => {
      let v = s;
      if (!hyphens && version !== 'nano') v = v.replace(/-/g, '');
      if (upper) v = v.toUpperCase();
      return v;
    }));
  }

  function copyAll() {
    navigator.clipboard.writeText(list.join('\n')).then(() => toast.success(`Copied ${list.length} IDs`));
  }

  function copyOne(s: string) {
    navigator.clipboard.writeText(s).then(() => toast.success('Copied'));
  }

  function download() {
    const blob = new Blob([list.join('\n')], { type: 'text/plain' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u; a.download = `${version}_ids.txt`; a.click();
    URL.revokeObjectURL(u);
  }

  return (
    <div className="space-y-5">
      <div className="card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <Label>Format</Label>
          <select value={version} onChange={(e) => setVersion(e.target.value as Version)} className="input-base w-full">
            <option value="v4">UUID v4 (random)</option>
            <option value="v7">UUID v7 (time-sortable)</option>
            <option value="nano">Nano ID</option>
          </select>
        </div>
        <div>
          <Label>Count</Label>
          <input type="number" min={1} max={1000} value={count} onChange={(e) => setCount(Math.max(1, Math.min(1000, parseInt(e.target.value) || 1)))} className="input-base w-full" />
        </div>
        {version === 'nano' ? (
          <div>
            <Label>Length</Label>
            <input type="number" min={4} max={64} value={nanoSize} onChange={(e) => setNanoSize(Math.max(4, Math.min(64, parseInt(e.target.value) || 21)))} className="input-base w-full" />
          </div>
        ) : (
          <label className="inline-flex items-center gap-2 cursor-pointer self-end">
            <input type="checkbox" checked={hyphens} onChange={(e) => setHyphens(e.target.checked)} />
            <span className="text-sm">Hyphens</span>
          </label>
        )}
        <label className="inline-flex items-center gap-2 cursor-pointer self-end">
          <input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} />
          <span className="text-sm">UPPERCASE</span>
        </label>
      </div>

      <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold">{list.length} ID{list.length > 1 ? 's' : ''}</p>
        <div className="flex items-center gap-2">
          <button onClick={download} className="btn-ghost text-sm">Download .txt</button>
          <button onClick={copyAll} className="btn-ghost text-sm">Copy all</button>
          <button onClick={regen} className="btn-brand text-sm">Generate</button>
        </div>
      </div>

      <div className="card p-3 max-h-[480px] overflow-auto">
        <ul className="divide-y" style={{ borderColor: 'rgb(var(--line))' }}>
          {list.map((s, i) => (
            <li key={i} className="flex items-center justify-between gap-3 px-3 py-2 font-mono text-xs">
              <span className="truncate">{s}</span>
              <button onClick={() => copyOne(s)} className="text-brand text-xs flex-shrink-0">Copy</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>{children}</label>;
}
