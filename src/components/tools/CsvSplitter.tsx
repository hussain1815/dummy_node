'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { parsePreview, splitByRows, splitBySize, type SplitOpts } from '@/lib/csv';
import { toast } from '@/components/Toast';

interface FileInfo { file: File; name: string; sizeMB: number; }
interface Preview { headers: string[]; rows: string[][]; delimiter: string; }

const DELIMS = [
  { v: 'auto', l: 'Auto-detect' },
  { v: ',',   l: 'Comma (,)' },
  { v: '\t',  l: 'Tab (\\t)' },
  { v: ';',   l: 'Semicolon (;)' },
  { v: '|',   l: 'Pipe (|)' },
];

export function CsvSplitter() {
  const [info, setInfo] = useState<FileInfo | null>(null);
  const [prev, setPrev] = useState<Preview | null>(null);
  const [opts, setOpts] = useState<SplitOpts>({
    mode: 'rows', rowsPerFile: 10000, mbPerFile: 5, includeHeader: true, delimiter: 'auto',
  });
  const [progress, setProgress] = useState(0);
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);

  const onDrop = useCallback(async (files: File[]) => {
    if (!files.length) return;
    const file = files[0];
    const sizeMB = file.size / (1024 * 1024);
    setInfo({ file, name: file.name, sizeMB });
    setPrev(null);
    setProgress(0);
    try {
      const r = await parsePreview(file, 100);
      setPrev(r);
      setOpts((p) => ({ ...p, delimiter: r.delimiter }));
      toast.success(`Loaded ${file.name} (${sizeMB.toFixed(2)} MB)`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'], 'text/plain': ['.csv', '.tsv', '.txt'] },
    multiple: false,
  });

  function reset() {
    setInfo(null); setPrev(null); setProgress(0); setLabel('');
  }

  async function run() {
    if (!info) return;
    setBusy(true); setProgress(0); setLabel('Splitting CSV…');
    try {
      const chunks = opts.mode === 'rows'
        ? await splitByRows(info.file, opts, setProgress)
        : await splitBySize(info.file, opts, setProgress);
      if (!chunks.length) { toast.error('No data to split'); return; }
      setLabel('Creating ZIP…'); setProgress(0);
      const zip = new JSZip();
      const base = info.name.replace(/\.csv$/i, '');
      chunks.forEach((c, i) => zip.file(`${base}_part${i + 1}.csv`, c));
      const blob = await zip.generateAsync({ type: 'blob' }, (m) => setProgress(Math.round(m.percent)));
      saveAs(blob, `${base}_split.zip`);
      toast.success(`Downloaded ${chunks.length} files as ZIP`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false); setProgress(0); setLabel('');
    }
  }

  return (
    <div className="space-y-5">
      {!info && (
        <div
          {...getRootProps()}
          className={`rounded-2xl p-10 sm:p-14 text-center cursor-pointer transition-all border-2 ${
            isDragActive && !isDragReject ? 'border-brand bg-brand/5'
            : isDragReject ? 'border-red-400 bg-red-50'
            : 'border-dashed'
          }`}
          style={{ borderColor: isDragActive ? undefined : 'rgb(var(--line))' }}
        >
          <input {...getInputProps()} />
          <div className="inline-flex w-14 h-14 rounded-2xl items-center justify-center text-white shadow-md" style={{ backgroundImage: 'linear-gradient(135deg, #18B6C6 0%, #08777C 100%)' }}>
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m6.75 12l-3-3m0 0l-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
          </div>
          <p className="mt-4 text-lg font-semibold">
            {isDragReject ? 'Only CSV / TSV files are supported' : isDragActive ? 'Release to load your file' : 'Drop your CSV file here'}
          </p>
          {!isDragActive && <p className="mt-1 text-sm" style={{ color: 'rgb(var(--ink-mute))' }}>or <span className="text-brand underline underline-offset-2 decoration-dotted">click to browse</span></p>}
        </div>
      )}

      {info && (
        <div className="card flex items-center justify-between p-4">
          <div className="min-w-0 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(24,182,198,0.10)', border: '1px solid rgba(24,182,198,0.22)' }}>
              <svg className="w-5 h-5 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">{info.name}</p>
              <p className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>{info.sizeMB.toFixed(2)} MB</p>
            </div>
          </div>
          <button onClick={reset} className="text-xs font-medium text-red-500 hover:text-red-600">Remove</button>
        </div>
      )}

      {prev && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'rgb(var(--line))' }}>
            <p className="text-sm font-semibold">Preview <span className="font-normal" style={{ color: 'rgb(var(--ink-mute))' }}>— first {prev.rows.length} rows</span></p>
            <code className="text-xs px-2 py-0.5 rounded-md chip">Delimiter: {labelDelim(prev.delimiter)}</code>
          </div>
          <div className="overflow-auto max-h-60">
            <table className="w-full text-xs text-left">
              <thead className="sticky top-0" style={{ background: 'rgb(var(--card))' }}>
                <tr>
                  <th className="px-3 py-2 w-10" style={{ color: 'rgb(var(--ink-mute))' }}>#</th>
                  {prev.headers.map((h, i) => (
                    <th key={i} className="px-3 py-2 font-semibold whitespace-nowrap max-w-[200px] truncate" title={h}>{h || `col_${i + 1}`}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {prev.rows.map((r, ri) => (
                  <tr key={ri} style={{ borderTop: '1px solid rgb(var(--line-soft))' }}>
                    <td className="px-3 py-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>{ri + 1}</td>
                    {prev.headers.map((_, ci) => (
                      <td key={ci} className="px-3 py-1.5 max-w-[200px] truncate" title={r[ci] ?? ''}>{r[ci] ?? '—'}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {prev && (
        <div className="card p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ModeCard active={opts.mode === 'rows'} label="By rows" onClick={() => setOpts({ ...opts, mode: 'rows' })}>
              <input type="number" min={1} value={opts.rowsPerFile} disabled={opts.mode !== 'rows'} onClick={(e) => e.stopPropagation()}
                onChange={(e) => setOpts({ ...opts, rowsPerFile: Math.max(1, parseInt(e.target.value) || 1) })}
                className="input-base w-full disabled:opacity-50" />
              <p className="text-xs mt-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>rows per file</p>
            </ModeCard>
            <ModeCard active={opts.mode === 'size'} label="By size" onClick={() => setOpts({ ...opts, mode: 'size' })}>
              <input type="number" min={1} value={opts.mbPerFile} disabled={opts.mode !== 'size'} onClick={(e) => e.stopPropagation()}
                onChange={(e) => setOpts({ ...opts, mbPerFile: Math.max(1, parseInt(e.target.value) || 1) })}
                className="input-base w-full disabled:opacity-50" />
              <p className="text-xs mt-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>MB per file</p>
            </ModeCard>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-4" style={{ borderTop: '1px solid rgb(var(--line))' }}>
            <label className="inline-flex items-center gap-2.5 cursor-pointer">
              <button type="button" onClick={() => setOpts({ ...opts, includeHeader: !opts.includeHeader })}
                aria-pressed={opts.includeHeader}
                className={`w-10 h-5 rounded-full relative transition ${opts.includeHeader ? '' : ''}`}
                style={{ backgroundImage: opts.includeHeader ? 'linear-gradient(135deg, #18B6C6 0%, #08777C 100%)' : undefined, background: opts.includeHeader ? undefined : 'rgb(var(--line))' }}>
                <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${opts.includeHeader ? 'left-5' : 'left-0.5'}`} />
              </button>
              <span className="text-sm">Include header in every file</span>
            </label>
            <div className="inline-flex items-center gap-2">
              <span className="text-sm" style={{ color: 'rgb(var(--ink-mute))' }}>Delimiter</span>
              <select value={opts.delimiter} onChange={(e) => setOpts({ ...opts, delimiter: e.target.value })} className="input-base">
                {DELIMS.map((d) => <option key={d.v} value={d.v}>{d.l}</option>)}
              </select>
            </div>
          </div>
        </div>
      )}

      {busy && (
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span>{label}</span>
            <span className="font-semibold text-brand">{progress}%</span>
          </div>
          <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'rgb(var(--line))' }}>
            <div className="h-full rounded-full transition-all" style={{ width: `${progress}%`, backgroundImage: 'linear-gradient(90deg, #18B6C6, #08777C)' }} />
          </div>
        </div>
      )}

      {prev && !busy && (
        <button onClick={run} className="btn-brand w-full py-4 text-base">
          Split CSV &amp; Download ZIP
        </button>
      )}
    </div>
  );
}

function ModeCard({ active, label, children, onClick }: { active: boolean; label: string; children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className={`text-left rounded-xl p-4 border-2 transition-all ${active ? 'border-brand' : ''}`}
      style={{ borderColor: active ? undefined : 'rgb(var(--line))', background: active ? 'rgba(24,182,198,0.05)' : 'rgb(var(--card))' }}>
      <div className="text-sm font-semibold mb-2">{label}</div>
      {children}
    </button>
  );
}

function labelDelim(d: string) {
  const map: Record<string, string> = { ',': 'Comma', '\t': 'Tab', ';': 'Semicolon', '|': 'Pipe' };
  return map[d] ?? `"${d}"`;
}
