'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import ReactCrop, { type Crop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { toast } from '@/components/Toast';

type Format = 'png' | 'jpeg' | 'webp';
type Tab = 'resize' | 'crop' | 'compress' | 'convert' | 'bg-remove';

interface Loaded { src: string; w: number; h: number; name: string; type: string; }

const TABS: { id: Tab; label: string }[] = [
  { id: 'resize',    label: 'Resize' },
  { id: 'crop',      label: 'Crop' },
  { id: 'compress',  label: 'Compress' },
  { id: 'convert',   label: 'Convert format' },
  { id: 'bg-remove', label: 'Remove BG' },
];

export function ImageResize() {
  const [tab, setTab] = useState<Tab>('resize');
  const [img, setImg] = useState<Loaded | null>(null);

  const onDrop = useCallback((files: File[]) => {
    if (!files.length) return;
    const f = files[0];
    const src = URL.createObjectURL(f);
    const el = new Image();
    el.onload = () => setImg({ src, w: el.width, h: el.height, name: f.name, type: f.type || 'image/png' });
    el.src = src;
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: { 'image/*': [] }, multiple: false });

  function reset() {
    if (img) URL.revokeObjectURL(img.src);
    setImg(null);
  }

  return (
    <div className="space-y-5">
      {!img && (
        <div {...getRootProps()} className={`rounded-2xl p-10 sm:p-14 text-center cursor-pointer border-2 ${isDragActive ? 'border-brand bg-brand/5' : 'border-dashed'}`} style={{ borderColor: isDragActive ? undefined : 'rgb(var(--line))' }}>
          <input {...getInputProps()} />
          <p className="text-lg font-semibold">{isDragActive ? 'Release to load image' : 'Drop an image here'}</p>
          <p className="mt-1 text-sm" style={{ color: 'rgb(var(--ink-mute))' }}>PNG, JPEG, WebP — anything your browser decodes</p>
        </div>
      )}

      {img && (
        <>
          <div className="card p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{img.name}</p>
              <p className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>{img.w} × {img.h} · {img.type}</p>
            </div>
            <button onClick={reset} className="text-xs text-red-500">Remove</button>
          </div>

          <div className="card p-2 flex flex-wrap gap-1.5">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={tab === t.id ? 'btn-brand text-xs px-3 py-1.5' : 'btn-ghost text-xs px-3 py-1.5'}>
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'resize'   && <ResizePanel img={img} />}
          {tab === 'crop'     && <CropPanel img={img} />}
          {tab === 'compress' && <CompressPanel img={img} />}
          {tab === 'convert'  && <ConvertPanel img={img} />}
          {tab === 'bg-remove' && <BgRemovePanel img={img} />}
        </>
      )}
    </div>
  );
}

// ----- Resize -----
function ResizePanel({ img }: { img: Loaded }) {
  const [w, setW] = useState(String(img.w));
  const [h, setH] = useState(String(img.h));
  const [lock, setLock] = useState(true);
  const [fmt, setFmt] = useState<Format>('png');
  const [quality, setQuality] = useState('0.9');

  useEffect(() => {
    if (!lock) return;
    const wn = parseInt(w);
    if (!Number.isFinite(wn) || wn <= 0) return;
    setH(String(Math.round(wn * (img.h / img.w))));
  }, [w, lock, img]);

  async function go() {
    const wn = Math.max(1, parseInt(w) || 0);
    const hn = Math.max(1, parseInt(h) || 0);
    const blob = await renderCanvas(img.src, (ctx, c) => {
      c.width = wn; c.height = hn;
      const tmp = new Image();
      tmp.src = img.src;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(tmp, 0, 0, wn, hn);
    }, fmt, parseFloat(quality));
    if (blob) saveBlob(blob, `${baseName(img.name)}_${wn}x${hn}.${fmt}`);
  }

  return (
    <>
      <PreviewImg src={img.src} />
      <div className="card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Field label="Width (px)"  value={w} onChange={setW} />
        <Field label="Height (px)" value={h} onChange={setH} disabled={lock} />
        <label className="inline-flex items-center gap-2 cursor-pointer self-end">
          <input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} />
          <span className="text-sm">Lock aspect ratio</span>
        </label>
        <FormatPicker fmt={fmt} setFmt={setFmt} quality={quality} setQuality={setQuality} />
      </div>
      <button onClick={go} className="btn-brand w-full py-4 text-base">Resize &amp; Download</button>
    </>
  );
}

// ----- Crop -----
function CropPanel({ img }: { img: Loaded }) {
  const [crop, setCrop] = useState<Crop>({ unit: '%', x: 10, y: 10, width: 80, height: 80 });
  const [fmt, setFmt] = useState<Format>('png');
  const [quality, setQuality] = useState('0.9');
  const imgRef = useRef<HTMLImageElement | null>(null);

  async function go() {
    const el = imgRef.current;
    if (!el) return;
    const scaleX = img.w / el.width;
    const scaleY = img.h / el.height;
    const px = (crop.unit === '%' ? (crop.x / 100) * el.width  : crop.x) * scaleX;
    const py = (crop.unit === '%' ? (crop.y / 100) * el.height : crop.y) * scaleY;
    const pw = (crop.unit === '%' ? (crop.width  / 100) * el.width  : crop.width)  * scaleX;
    const ph = (crop.unit === '%' ? (crop.height / 100) * el.height : crop.height) * scaleY;

    const blob = await renderCanvas(img.src, (ctx, c) => {
      c.width = Math.max(1, Math.round(pw));
      c.height = Math.max(1, Math.round(ph));
      const tmp = new Image();
      tmp.src = img.src;
      ctx.drawImage(tmp, px, py, pw, ph, 0, 0, c.width, c.height);
    }, fmt, parseFloat(quality));
    if (blob) saveBlob(blob, `${baseName(img.name)}_cropped.${fmt}`);
  }

  return (
    <>
      <div className="card p-4 flex items-center justify-center">
        <ReactCrop crop={crop} onChange={(c) => setCrop(c)}>
          <img ref={imgRef} src={img.src} alt="" style={{ maxHeight: 360 }} />
        </ReactCrop>
      </div>
      <div className="card p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormatPicker fmt={fmt} setFmt={setFmt} quality={quality} setQuality={setQuality} />
      </div>
      <button onClick={go} className="btn-brand w-full py-4 text-base">Crop &amp; Download</button>
    </>
  );
}

// ----- Compress -----
function CompressPanel({ img }: { img: Loaded }) {
  const [quality, setQuality] = useState('0.7');
  const [fmt, setFmt] = useState<Format>('jpeg');
  const [estSize, setEstSize] = useState<number | null>(null);

  async function estimate() {
    const blob = await renderCanvas(img.src, (ctx, c) => {
      c.width = img.w; c.height = img.h;
      const tmp = new Image(); tmp.src = img.src;
      ctx.drawImage(tmp, 0, 0);
    }, fmt, parseFloat(quality));
    if (blob) setEstSize(blob.size);
  }

  async function go() {
    const blob = await renderCanvas(img.src, (ctx, c) => {
      c.width = img.w; c.height = img.h;
      const tmp = new Image(); tmp.src = img.src;
      ctx.drawImage(tmp, 0, 0);
    }, fmt, parseFloat(quality));
    if (blob) saveBlob(blob, `${baseName(img.name)}_compressed.${fmt}`);
  }

  return (
    <>
      <PreviewImg src={img.src} />
      <div className="card p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>Format</label>
            <select value={fmt} onChange={(e) => setFmt(e.target.value as Format)} className="input-base w-full">
              <option value="jpeg">JPEG (lossy, best compression)</option>
              <option value="webp">WebP (smaller, modern)</option>
              <option value="png">PNG (lossless)</option>
            </select>
          </div>
          {fmt !== 'png' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>Quality ({quality})</label>
              <input type="range" min={0.1} max={1} step={0.05} value={quality} onChange={(e) => setQuality(e.target.value)} className="w-full" />
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={estimate} className="btn-ghost text-sm">Estimate size</button>
          {estSize !== null && (
            <span className="text-sm" style={{ color: 'rgb(var(--ink-soft))' }}>
              Estimated: <span className="font-semibold">{(estSize / 1024).toFixed(1)} KB</span>
            </span>
          )}
        </div>
      </div>
      <button onClick={go} className="btn-brand w-full py-4 text-base">Compress &amp; Download</button>
    </>
  );
}

// ----- Convert format -----
function ConvertPanel({ img }: { img: Loaded }) {
  const [fmt, setFmt] = useState<Format>('jpeg');
  const [quality, setQuality] = useState('0.92');

  async function go() {
    const blob = await renderCanvas(img.src, (ctx, c) => {
      c.width = img.w; c.height = img.h;
      const tmp = new Image(); tmp.src = img.src;
      ctx.drawImage(tmp, 0, 0);
    }, fmt, parseFloat(quality));
    if (blob) saveBlob(blob, `${baseName(img.name)}.${fmt}`);
  }

  return (
    <>
      <PreviewImg src={img.src} />
      <div className="card p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormatPicker fmt={fmt} setFmt={setFmt} quality={quality} setQuality={setQuality} />
      </div>
      <button onClick={go} className="btn-brand w-full py-4 text-base">Convert &amp; Download</button>
    </>
  );
}

// ----- Background removal (lazy-load model) -----
function BgRemovePanel({ img }: { img: Loaded }) {
  const [busy, setBusy] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState('');

  async function go() {
    setBusy(true);
    setProgress('Loading model (first use downloads ~10 MB)…');
    try {
      const { removeBackground } = await import('@imgly/background-removal');
      setProgress('Processing image…');
      const blob = await removeBackground(img.src, {
        progress: (key, current, total) => {
          if (total) setProgress(`${key}: ${Math.round((current / total) * 100)}%`);
        },
      });
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      toast.success('Background removed');
    } catch (e) {
      toast.error((e as Error).message || 'Background removal failed');
    } finally {
      setBusy(false);
      setProgress('');
    }
  }

  function download() {
    if (!resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = `${baseName(img.name)}_nobg.png`;
    a.click();
  }

  return (
    <>
      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="text-center">
          <p className="text-xs uppercase tracking-wider mb-2" style={{ color: 'rgb(var(--ink-mute))' }}>Original</p>
          <img src={img.src} alt="" className="max-h-72 mx-auto rounded-lg" />
        </div>
        <div className="text-center" style={{ background: 'repeating-conic-gradient(rgb(var(--bg-soft)) 0% 25%, rgb(var(--card)) 0% 50%) 50% / 20px 20px' }}>
          <p className="text-xs uppercase tracking-wider mb-2 pt-3" style={{ color: 'rgb(var(--ink-mute))' }}>Result</p>
          {resultUrl
            ? <img src={resultUrl} alt="" className="max-h-72 mx-auto rounded-lg" />
            : <p className="text-sm py-12" style={{ color: 'rgb(var(--ink-mute))' }}>Run to see result</p>}
        </div>
      </div>
      {busy && <p className="text-xs text-center" style={{ color: 'rgb(var(--ink-mute))' }}>{progress}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button onClick={go} disabled={busy} className="btn-brand py-4 disabled:opacity-60">
          {busy ? 'Working…' : 'Remove background'}
        </button>
        <button onClick={download} disabled={!resultUrl} className="btn-ghost py-4 disabled:opacity-40">Download PNG</button>
      </div>
      <p className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>
        Runs entirely in your browser via @imgly/background-removal. The model (~10 MB) is downloaded once and cached. First use can take 15–30 s on slower devices.
      </p>
    </>
  );
}

// ----- Helpers -----

function PreviewImg({ src }: { src: string }) {
  return (
    <div className="card p-4 text-center">
      <img src={src} alt="" className="max-h-72 mx-auto rounded-lg" />
    </div>
  );
}

function FormatPicker({ fmt, setFmt, quality, setQuality }: { fmt: Format; setFmt: (f: Format) => void; quality: string; setQuality: (q: string) => void }) {
  return (
    <>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>Output format</label>
        <select value={fmt} onChange={(e) => setFmt(e.target.value as Format)} className="input-base w-full">
          <option value="png">PNG</option>
          <option value="jpeg">JPEG</option>
          <option value="webp">WebP</option>
        </select>
      </div>
      {fmt !== 'png' && (
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>Quality ({quality})</label>
          <input type="range" min={0.1} max={1} step={0.05} value={quality} onChange={(e) => setQuality(e.target.value)} className="w-full" />
        </div>
      )}
    </>
  );
}

function Field({ label, value, onChange, disabled }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>{label}</label>
      <input type="number" min={1} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} className="input-base w-full disabled:opacity-50" />
    </div>
  );
}

function baseName(name: string): string {
  return name.replace(/\.[^.]+$/, '');
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
  toast.success('Downloaded');
}

function renderCanvas(
  src: string,
  paint: (ctx: CanvasRenderingContext2D, c: HTMLCanvasElement) => void,
  fmt: Format,
  quality?: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = document.createElement('canvas');
      const ctx = c.getContext('2d');
      if (!ctx) return resolve(null);
      // Set size before drawing
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      paint(ctx, c);
      const mime = `image/${fmt}`;
      const q = fmt === 'png' ? undefined : quality;
      c.toBlob((b) => resolve(b), mime, q);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
