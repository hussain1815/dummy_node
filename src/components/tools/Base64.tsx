'use client';

import { useCallback, useMemo, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from '@/components/Toast';

function encode(s: string, urlSafe: boolean): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  let b64 = btoa(bin);
  if (urlSafe) b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return b64;
}

function decode(s: string): string {
  let v = s.replace(/-/g, '+').replace(/_/g, '/').trim();
  while (v.length % 4) v += '=';
  const bin = atob(v);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

// Parse a data: URL → bytes + mime. Returns null on parse failure.
function parseDataUrl(s: string): { mime: string; bytes: Uint8Array } | null {
  const m = s.trim().match(/^data:([^;,]+)(;[^,]*)?,(.*)$/s);
  if (!m) return null;
  const mime = m[1];
  const meta = m[2] || '';
  const payload = m[3];
  const isB64 = /;base64/i.test(meta);
  try {
    if (isB64) {
      let v = payload.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
      while (v.length % 4) v += '=';
      const bin = atob(v);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return { mime, bytes };
    }
    const decoded = decodeURIComponent(payload);
    const bytes = new TextEncoder().encode(decoded);
    return { mime, bytes };
  } catch {
    return null;
  }
}

// Detect whether plain base64 input might be a file (long, alphabet-only, contains no spaces).
function looksLikePureBase64(s: string): boolean {
  const t = s.trim();
  return t.length > 64 && /^[A-Za-z0-9+/=_-]+$/.test(t);
}

function extFromMime(mime: string): string {
  const map: Record<string, string> = {
    'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg',
    'application/pdf': 'pdf', 'application/zip': 'zip', 'application/json': 'json',
    'text/plain': 'txt', 'text/csv': 'csv', 'text/html': 'html',
    'application/octet-stream': 'bin',
  };
  return map[mime] || (mime.split('/')[1] || 'bin');
}

function humanSize(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function Base64() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('Hello, FlowToolkit!');
  const [output, setOutput] = useState('');
  const [urlSafe, setUrlSafe] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // Track an attached file so we can preview / re-download
  const [attached, setAttached] = useState<{ name: string; mime: string; size: number } | null>(null);

  // For decode mode: parsed binary preview (image or downloadable)
  const decoded = useMemo(() => {
    if (mode !== 'decode') return null;
    const v = input.trim();
    if (!v) return null;
    // Try data: URL first
    if (v.startsWith('data:')) return parseDataUrl(v);
    if (looksLikePureBase64(v)) {
      try {
        let s = v.replace(/-/g, '+').replace(/_/g, '/');
        while (s.length % 4) s += '=';
        const bin = atob(s);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return { mime: 'application/octet-stream', bytes };
      } catch { return null; }
    }
    return null;
  }, [input, mode]);

  const decodedImageUrl = useMemo(() => {
    if (!decoded || !decoded.mime.startsWith('image/')) return null;
    const blob = new Blob([decoded.bytes as BlobPart], { type: decoded.mime });
    return URL.createObjectURL(blob);
  }, [decoded]);

  function run() {
    setErr(null);
    try {
      setOutput(mode === 'encode' ? encode(input, urlSafe) : decode(input));
      toast.success(mode === 'encode' ? 'Encoded' : 'Decoded');
    } catch (e) {
      setErr((e as Error).message || 'Failed');
    }
  }

  function swap() {
    const next = mode === 'encode' ? 'decode' : 'encode';
    setMode(next);
    setInput(output || input);
    setOutput('');
    setAttached(null);
  }

  // Encode an arbitrary file → data URL or raw base64
  const onEncodeDrop = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) {
        bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 0x8000)));
      }
      let b64 = btoa(bin);
      if (urlSafe) b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      const data = `data:${file.type || 'application/octet-stream'};base64,${b64}`;
      setMode('encode');
      setInput(`(file: ${file.name}, ${humanSize(file.size)})`);
      setOutput(data);
      setAttached({ name: file.name, mime: file.type || 'application/octet-stream', size: file.size });
      toast.success('File encoded');
    } catch (e) {
      toast.error((e as Error).message || 'Encode failed');
    }
  }, [urlSafe]);

  const encodeDz = useDropzone({ onDrop: onEncodeDrop, multiple: false });

  function copy() {
    if (!output) return;
    navigator.clipboard.writeText(output).then(() => toast.success('Copied'));
  }

  function downloadDecodedFile() {
    if (!decoded) return;
    const blob = new Blob([decoded.bytes as BlobPart], { type: decoded.mime });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = `decoded.${extFromMime(decoded.mime)}`;
    a.click();
    URL.revokeObjectURL(u);
  }

  function downloadEncodedAsFile() {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/plain' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u; a.download = 'encoded.txt'; a.click();
    URL.revokeObjectURL(u);
  }

  return (
    <div className="space-y-5">
      <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(['encode', 'decode'] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)}
              className={mode === m ? 'btn-brand text-xs px-3 py-1.5 capitalize' : 'btn-ghost text-xs px-3 py-1.5 capitalize'}>
              {m}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 cursor-pointer text-sm">
            <input type="checkbox" checked={urlSafe} onChange={(e) => setUrlSafe(e.target.checked)} />
            URL-safe
          </label>
          <button onClick={swap} className="btn-ghost text-xs px-3 py-1.5">Swap</button>
          <button onClick={run} className="btn-brand text-sm">Run</button>
        </div>
      </div>

      {/* File dropzone (encode mode only) */}
      {mode === 'encode' && (
        <div
          {...encodeDz.getRootProps()}
          className={`rounded-2xl p-5 text-center cursor-pointer border-2 ${encodeDz.isDragActive ? 'border-brand bg-brand/5' : 'border-dashed'}`}
          style={{ borderColor: encodeDz.isDragActive ? undefined : 'rgb(var(--line))' }}
        >
          <input {...encodeDz.getInputProps()} />
          <p className="text-sm font-semibold">
            {encodeDz.isDragActive ? 'Release to encode file' : 'Drop any file here to encode (or click to browse)'}
          </p>
          <p className="mt-1 text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>
            Image / PDF / archive — outputs a ready-to-use <code>data:</code> URL.
          </p>
          {attached && (
            <p className="mt-2 chip text-[10px] inline-flex">
              {attached.name} · {attached.mime} · {humanSize(attached.size)}
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-4">
          <p className="text-sm font-semibold mb-3">{mode === 'encode' ? 'Plain text' : 'Base64 input (text, raw, or data: URL)'}</p>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} className="input-base w-full h-72 font-mono text-xs resize-y" spellCheck={false} />
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold">{mode === 'encode' ? 'Base64 output' : 'Decoded text'}</p>
            <div className="flex items-center gap-2">
              <button onClick={copy} disabled={!output} className="text-xs text-brand disabled:opacity-40">Copy</button>
              {mode === 'encode' && (
                <button onClick={downloadEncodedAsFile} disabled={!output} className="text-xs text-brand disabled:opacity-40">Save .txt</button>
              )}
            </div>
          </div>
          <textarea value={output} readOnly className="input-base w-full h-72 font-mono text-xs resize-y" spellCheck={false} />
        </div>
      </div>

      {/* Decoded file / image preview */}
      {mode === 'decode' && decoded && (
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm font-semibold">Decoded binary</p>
              <p className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>
                {decoded.mime} · {humanSize(decoded.bytes.byteLength)}
              </p>
            </div>
            <button onClick={downloadDecodedFile} className="btn-brand text-sm">Download file</button>
          </div>
          {decodedImageUrl && (
            <div className="rounded-xl p-3 flex items-center justify-center" style={{ background: 'rgb(var(--bg-soft))' }}>
              <img src={decodedImageUrl} alt="Decoded preview" className="max-h-80 max-w-full rounded-lg" />
            </div>
          )}
        </div>
      )}

      {err && (
        <div className="card p-4 border" style={{ borderColor: '#ef4444', background: 'rgba(239,68,68,0.05)' }}>
          <p className="text-sm font-semibold text-red-600">Error</p>
          <p className="text-xs mt-1 font-mono" style={{ color: 'rgb(var(--ink-soft))' }}>{err}</p>
        </div>
      )}
    </div>
  );
}
