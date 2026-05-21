'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from '@/components/Toast';

// ----- Types -----

type Rot = 0 | 90 | 180 | 270;

type FontFam = 'helvetica' | 'times' | 'courier';

interface TextAnnot {
  kind: 'text';
  nx: number; ny: number;
  value: string;
  size: number;
  color: string;
  font: FontFam;
  bold: boolean;
  italic: boolean;
  rotation?: number; // degrees, clockwise visually
}
interface DrawAnnot  { kind: 'draw';  points: { nx: number; ny: number }[]; color: string; thickness: number; }
interface ImageAnnot { kind: 'image'; nx: number; ny: number; nw: number; nh: number; dataUrl: string; rotation?: number; }
interface RectAnnot  { kind: 'rect';  nx: number; ny: number; nw: number; nh: number; fill: string; rotation?: number; }
type Annot = TextAnnot | DrawAnnot | ImageAnnot | RectAnnot;

const FONT_FAMILIES: { id: FontFam; label: string; css: string }[] = [
  { id: 'helvetica', label: 'Helvetica',  css: 'Helvetica, Arial, sans-serif' },
  { id: 'times',     label: 'Times Roman', css: '"Times New Roman", Times, serif' },
  { id: 'courier',   label: 'Courier',    css: '"Courier New", Courier, monospace' },
];

interface PageItem {
  id: string;
  srcDocIndex: number;
  srcPageIndex: number;
  rotation: Rot;
  thumb: string;            // small data URL for grid
  annots: Annot[];          // edits saved against this page
}

interface SrcDoc {
  name: string;
  bytes: ArrayBuffer;
  pageCount: number;
}

// ----- Component -----

export function PdfEditor() {
  const [docs, setDocs] = useState<SrcDoc[]>([]);
  const [pages, setPages] = useState<PageItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [busyMsg, setBusyMsg] = useState('');
  const [dragId, setDragId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);

  // ----- Load PDFs -----

  const onDrop = useCallback(async (files: File[]) => {
    if (!files.length) return;
    setBusy(true);
    setBusyMsg('Reading PDFs…');
    try {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc =
        `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

      const newDocs: SrcDoc[] = [...docs];
      const newPages: PageItem[] = [...pages];
      for (const f of files) {
        const buf = await f.arrayBuffer();
        const docIndex = newDocs.length;
        const pdf = await pdfjs.getDocument({ data: buf.slice(0) }).promise;
        newDocs.push({ name: f.name, bytes: buf, pageCount: pdf.numPages });
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 0.45 });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          await page.render({ canvasContext: ctx, viewport }).promise;
          newPages.push({
            id: `${docIndex}-${i}-${Math.random().toString(36).slice(2, 7)}`,
            srcDocIndex: docIndex,
            srcPageIndex: i - 1,
            rotation: 0,
            thumb: canvas.toDataURL('image/png'),
            annots: [],
          });
        }
      }
      setDocs(newDocs);
      setPages(newPages);
      toast.success(`Loaded ${files.length} PDF${files.length > 1 ? 's' : ''}`);
    } catch (e) {
      toast.error((e as Error).message || 'Failed to load PDF');
    } finally {
      setBusy(false);
      setBusyMsg('');
    }
  }, [docs, pages]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'application/pdf': ['.pdf'] }, multiple: true,
  });

  function reset() { setDocs([]); setPages([]); }

  // ----- Page ops -----

  function rotate(id: string) {
    setPages((arr) => arr.map((p) => p.id === id
      ? { ...p, rotation: ((p.rotation + 90) % 360) as Rot }
      : p));
  }
  function remove(id: string) {
    setPages((arr) => arr.filter((p) => p.id !== id));
  }

  function onDragStart(id: string) { setDragId(id); }
  function onDragEnd() { setDragId(null); }
  function onDropOnto(targetId: string) {
    if (!dragId || dragId === targetId) return;
    setPages((arr) => {
      const from = arr.findIndex((p) => p.id === dragId);
      const to   = arr.findIndex((p) => p.id === targetId);
      if (from < 0 || to < 0) return arr;
      const next = [...arr];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDragId(null);
  }

  function clearAnnots(id: string) {
    setPages((arr) => arr.map((p) => p.id === id ? { ...p, annots: [] } : p));
  }

  function saveAnnots(id: string, annots: Annot[]) {
    setPages((arr) => arr.map((p) => p.id === id ? { ...p, annots } : p));
  }

  // ----- Build helpers -----

  async function bakeAnnots(pdfPage: import('pdf-lib').PDFPage, annots: Annot[]) {
    if (!annots.length) return;
    const { rgb, StandardFonts } = await import('pdf-lib');
    const { width, height } = pdfPage.getSize();
    const doc = pdfPage.doc;

    const fontCache: Partial<Record<string, import('pdf-lib').PDFFont>> = {};
    async function getFont(fam: FontFam, bold: boolean, italic: boolean) {
      const key = `${fam}-${bold ? 'b' : ''}${italic ? 'i' : ''}`;
      if (fontCache[key]) return fontCache[key]!;
      const map: Record<string, keyof typeof StandardFonts> = {
        'helvetica-':   'Helvetica',
        'helvetica-b':  'HelveticaBold',
        'helvetica-i':  'HelveticaOblique',
        'helvetica-bi': 'HelveticaBoldOblique',
        'times-':       'TimesRoman',
        'times-b':      'TimesRomanBold',
        'times-i':      'TimesRomanItalic',
        'times-bi':     'TimesRomanBoldItalic',
        'courier-':     'Courier',
        'courier-b':    'CourierBold',
        'courier-i':    'CourierOblique',
        'courier-bi':   'CourierBoldOblique',
      };
      const std = StandardFonts[map[key]];
      const f = await doc.embedFont(std);
      fontCache[key] = f;
      return f;
    }

    const hexToRgb = (hex: string) => {
      const m = hex.replace('#', '');
      const r = parseInt(m.slice(0, 2), 16) / 255;
      const g = parseInt(m.slice(2, 4), 16) / 255;
      const b = parseInt(m.slice(4, 6), 16) / 255;
      return rgb(r, g, b);
    };

    const { degrees } = await import('pdf-lib');

    // Compute the (x,y) anchor needed so that visually-centered rotation by θ around bbox center
    // matches CSS's `transform: rotate(θ) ; transform-origin: 50% 50%`.
    // pdf-lib rotates about its (x,y) anchor; we offset so rotation appears centered.
    // CSS rotation direction (clockwise) maps to PDF rotation direction with same sign.
    function centerAnchor(x: number, y: number, w: number, h: number, deg: number) {
      const t = -deg * Math.PI / 180; // PDF y-axis flipped — negate so CSS-CW matches visually
      const cos = Math.cos(t), sin = Math.sin(t);
      const cx = x + w / 2, cy = y + h / 2;
      // After rotating the box around its own (x,y) anchor by t, the new bbox center
      // is at (x + (w/2)*cos - (h/2)*sin, y + (w/2)*sin + (h/2)*cos). Solve for new x,y.
      const newX = cx - ((w / 2) * cos - (h / 2) * sin);
      const newY = cy - ((w / 2) * sin + (h / 2) * cos);
      return { x: newX, y: newY };
    }

    for (const a of annots) {
      if (a.kind === 'text') {
        const f = await getFont(a.font, a.bold, a.italic);
        const fontWidth = f.widthOfTextAtSize(a.value, a.size);
        const fontHeight = a.size;
        const baseX = a.nx * width;
        const baseY = height - a.ny * height - fontHeight; // visual top-left → pdf-lib text origin (baseline-ish)
        const rot = a.rotation ?? 0;
        const { x, y } = rot ? centerAnchor(baseX, baseY, fontWidth, fontHeight, rot) : { x: baseX, y: baseY };
        pdfPage.drawText(a.value, {
          x, y,
          size: a.size,
          color: hexToRgb(a.color),
          font: f,
          rotate: rot ? degrees(-rot) : undefined,
        });
      } else if (a.kind === 'draw' && a.points.length > 1) {
        const col = hexToRgb(a.color);
        for (let i = 1; i < a.points.length; i++) {
          const p0 = a.points[i - 1], p1 = a.points[i];
          pdfPage.drawLine({
            start: { x: p0.nx * width, y: height - p0.ny * height },
            end:   { x: p1.nx * width, y: height - p1.ny * height },
            thickness: a.thickness,
            color: col,
          });
        }
      } else if (a.kind === 'rect') {
        const m = a.fill.replace('#', '');
        const r = parseInt(m.slice(0, 2), 16) / 255;
        const g = parseInt(m.slice(2, 4), 16) / 255;
        const b = parseInt(m.slice(4, 6), 16) / 255;
        const baseX = a.nx * width;
        const baseY = height - a.ny * height - a.nh * height;
        const w = a.nw * width, h = a.nh * height;
        const rot = a.rotation ?? 0;
        const { x, y } = rot ? centerAnchor(baseX, baseY, w, h, rot) : { x: baseX, y: baseY };
        pdfPage.drawRectangle({
          x, y, width: w, height: h,
          color: rgb(r, g, b),
          rotate: rot ? degrees(-rot) : undefined,
        });
      } else if (a.kind === 'image') {
        const mime = a.dataUrl.match(/^data:([^;]+);/)?.[1] || 'image/png';
        // Strip data: prefix
        const base64 = a.dataUrl.split(',')[1] ?? '';
        const bin = atob(base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        let embed: import('pdf-lib').PDFImage;
        try {
          embed = mime.includes('jpeg') || mime.includes('jpg')
            ? await doc.embedJpg(bytes)
            : await doc.embedPng(bytes);
        } catch {
          // Fallback: rasterize through canvas to PNG
          const png = await dataUrlToPngBytes(a.dataUrl);
          embed = await doc.embedPng(png);
        }
        const baseX = a.nx * width;
        const baseY = height - a.ny * height - a.nh * height;
        const w = a.nw * width, h = a.nh * height;
        const rot = a.rotation ?? 0;
        const { x, y } = rot ? centerAnchor(baseX, baseY, w, h, rot) : { x: baseX, y: baseY };
        pdfPage.drawImage(embed, {
          x, y, width: w, height: h,
          rotate: rot ? degrees(-rot) : undefined,
        });
      }
    }
  }

  async function buildSinglePdf(page: PageItem): Promise<Blob> {
    const { PDFDocument, degrees } = await import('pdf-lib');
    const out = await PDFDocument.create();
    const src = await PDFDocument.load(docs[page.srcDocIndex].bytes.slice(0));
    const [copied] = await out.copyPages(src, [page.srcPageIndex]);
    if (page.rotation) copied.setRotation(degrees(page.rotation));
    out.addPage(copied);
    if (page.annots.length) await bakeAnnots(out.getPages()[0], page.annots);
    const bytes = await out.save();
    const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    return new Blob([ab], { type: 'application/pdf' });
  }

  async function extractPage(p: PageItem) {
    try {
      setBusy(true); setBusyMsg('Extracting page…');
      const blob = await buildSinglePdf(p);
      saveBlob(blob, `page_${p.srcPageIndex + 1}.pdf`);
      toast.success('Page extracted');
    } catch (e) {
      toast.error((e as Error).message || 'Extract failed');
    } finally {
      setBusy(false); setBusyMsg('');
    }
  }

  async function splitAll() {
    if (!pages.length) return;
    setBusy(true); setBusyMsg('Building split files…');
    try {
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      for (let i = 0; i < pages.length; i++) {
        const blob = await buildSinglePdf(pages[i]);
        const buf = await blob.arrayBuffer();
        zip.file(`page_${i + 1}.pdf`, buf);
      }
      const out = await zip.generateAsync({ type: 'blob' });
      saveBlob(out, 'pdf_split.zip');
      toast.success(`Split into ${pages.length} files`);
    } catch (e) {
      toast.error((e as Error).message || 'Split failed');
    } finally {
      setBusy(false); setBusyMsg('');
    }
  }

  async function exportMerged() {
    if (!pages.length) { toast.error('No pages to export'); return; }
    setBusy(true);
    setBusyMsg('Building PDF…');
    try {
      const { PDFDocument, degrees } = await import('pdf-lib');
      const out = await PDFDocument.create();
      const srcDocs = await Promise.all(docs.map((d) => PDFDocument.load(d.bytes.slice(0))));
      for (const p of pages) {
        const [copied] = await out.copyPages(srcDocs[p.srcDocIndex], [p.srcPageIndex]);
        if (p.rotation) copied.setRotation(degrees(p.rotation));
        const added = out.addPage(copied);
        if (p.annots.length) await bakeAnnots(added, p.annots);
      }
      const bytes = await out.save();
      const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      saveBlob(new Blob([ab], { type: 'application/pdf' }), 'merged.pdf');
      toast.success(`Exported ${pages.length} page${pages.length > 1 ? 's' : ''}`);
    } catch (e) {
      toast.error((e as Error).message || 'Export failed');
    } finally {
      setBusy(false);
      setBusyMsg('');
    }
  }

  const previewPage = previewId ? pages.find((p) => p.id === previewId) : null;
  const editPage    = editId    ? pages.find((p) => p.id === editId)    : null;

  // ----- Render -----

  return (
    <div className="space-y-5">
      {/* Dropzone */}
      <div {...getRootProps()} className={`rounded-2xl p-8 text-center cursor-pointer border-2 ${isDragActive ? 'border-brand bg-brand/5' : 'border-dashed'}`} style={{ borderColor: isDragActive ? undefined : 'rgb(var(--line))' }}>
        <input {...getInputProps()} />
        <p className="text-base font-semibold">
          {isDragActive ? 'Release to add PDF(s)' : pages.length ? 'Drop more PDFs to merge' : 'Drop one or more PDFs here'}
        </p>
        <p className="mt-1 text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>
          Multiple PDFs merge into one queue. Drag thumbnails to reorder. All processing is local.
        </p>
      </div>

      {/* Capabilities banner */}
      <div className="card p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-7 gap-2 text-xs">
        <Cap icon="merge"   label="Merge" />
        <Cap icon="split"   label="Split" />
        <Cap icon="rotate"  label="Rotate" />
        <Cap icon="trash"   label="Delete" />
        <Cap icon="reorder" label="Reorder" />
        <Cap icon="eye"     label="Preview" />
        <Cap icon="pencil"  label="Edit" />
      </div>

      {busy && (
        <div className="card p-4 text-sm text-center" style={{ color: 'rgb(var(--ink-soft))' }}>{busyMsg}</div>
      )}

      {pages.length > 0 && (
        <>
          <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold">{pages.length} page{pages.length > 1 ? 's' : ''} · {docs.length} source PDF{docs.length > 1 ? 's' : ''}</p>
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={reset} className="btn-ghost text-xs">Clear all</button>
              <button onClick={splitAll} disabled={busy} className="btn-ghost text-xs">Split each → ZIP</button>
              <button onClick={exportMerged} disabled={busy} className="btn-brand text-sm">Export merged PDF</button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {pages.map((p, i) => {
              const isDragSrc = dragId === p.id;
              const edited = p.annots.length > 0;
              return (
                <div
                  key={p.id}
                  className={`card p-3 flex flex-col select-none transition-all ${isDragSrc ? 'opacity-50' : 'cursor-grab'}`}
                  draggable
                  onDragStart={() => onDragStart(p.id)}
                  onDragEnd={onDragEnd}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.preventDefault(); onDropOnto(p.id); }}
                >
                  <button
                    type="button"
                    onClick={() => setPreviewId(p.id)}
                    className="relative aspect-[3/4] overflow-hidden rounded-lg flex items-center justify-center hover:ring-2 hover:ring-brand/40"
                    style={{ background: 'rgb(var(--bg-soft))' }}
                    aria-label="Preview page"
                  >
                    <img src={p.thumb} alt="" className="max-w-full max-h-full pointer-events-none" style={{ transform: `rotate(${p.rotation}deg)` }} />
                    <span className="absolute top-1 left-1 chip text-[10px] py-0">#{i + 1}</span>
                    {edited && (
                      <span className="absolute top-1 right-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white" style={{ backgroundImage: 'linear-gradient(135deg, #18B6C6, #08777C)' }}>
                        Edited
                      </span>
                    )}
                  </button>
                  <p className="mt-2 text-[11px] truncate" style={{ color: 'rgb(var(--ink-mute))' }}>
                    {docs[p.srcDocIndex]?.name} · p{p.srcPageIndex + 1}
                  </p>
                  <div className="mt-2 grid grid-cols-4 gap-1">
                    <IconBtn label="Edit" onClick={() => setEditId(p.id)}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </IconBtn>
                    <IconBtn label="Rotate" onClick={() => rotate(p.id)}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </IconBtn>
                    <IconBtn label="Extract page (PDF)" onClick={() => extractPage(p)}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </IconBtn>
                    <IconBtn label="Delete" onClick={() => remove(p.id)}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </IconBtn>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-center" style={{ color: 'rgb(var(--ink-mute))' }}>
            Drag any thumbnail and drop on another to reorder. Click a thumbnail to preview. Use the pencil icon to add text or freehand annotations.
          </p>
        </>
      )}

      {!pages.length && !busy && (
        <div className="card p-5 text-sm" style={{ color: 'rgb(var(--ink-soft))' }}>
          <p className="font-semibold mb-2">What you can do</p>
          <ul className="space-y-1.5 text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>
            <li>• <strong>Merge</strong> multiple PDFs into a single output.</li>
            <li>• <strong>Split</strong> any single page out, or split every page into a ZIP.</li>
            <li>• <strong>Rotate</strong> any page in 90° steps.</li>
            <li>• <strong>Delete</strong> unwanted pages.</li>
            <li>• <strong>Reorder</strong> by dragging thumbnails.</li>
            <li>• <strong>Preview</strong> any page at full size.</li>
            <li>• <strong>Edit</strong> — add text and freehand annotations that bake into the exported PDF.</li>
          </ul>
        </div>
      )}

      {/* Preview overlay */}
      {previewPage && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.7)' }}
          onClick={() => setPreviewId(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <img src={previewPage.thumb} alt="" className="max-w-full max-h-[90vh] rounded-xl shadow-2xl" style={{ transform: `rotate(${previewPage.rotation}deg)` }} />
            <button
              onClick={() => setPreviewId(null)}
              className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-white text-black flex items-center justify-center shadow-lg"
              aria-label="Close preview"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editPage && (
        <PageEditor
          page={editPage}
          docBytes={docs[editPage.srcDocIndex].bytes}
          onClose={() => setEditId(null)}
          onSave={(annots) => { saveAnnots(editPage.id, annots); setEditId(null); toast.success('Edits saved'); }}
          onClear={() => { clearAnnots(editPage.id); }}
        />
      )}
    </div>
  );
}

// ----- Sub: capability chip -----

function Cap({ icon, label }: { icon: string; label: string }) {
  const paths: Record<string, string> = {
    merge:   'M8 3v4M8 17v4M3 8h4M3 16h4M16 7l-9 9M21 12h-4M14 21v-4',
    split:   'M14 5l7 7-7 7M3 12h18',
    rotate:  'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
    trash:   'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M1 7h22M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3',
    reorder: 'M4 6h16M4 12h16M4 18h16',
    eye:     'M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z',
    pencil:  'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
  };
  return (
    <div className="inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5" style={{ background: 'rgb(var(--bg-soft))', border: '1px solid rgb(var(--line))' }}>
      <svg className="w-4 h-4 text-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
        {paths[icon].split(' M').map((seg, i) => <path key={i} strokeLinecap="round" strokeLinejoin="round" d={i === 0 ? seg : 'M' + seg} />)}
      </svg>
      <span className="font-semibold">{label}</span>
    </div>
  );
}

function IconBtn({ children, onClick, disabled, label }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; label: string }) {
  return (
    <button onClick={onClick} disabled={disabled} title={label} aria-label={label}
      className="inline-flex items-center justify-center h-8 rounded-md disabled:opacity-30 transition hover:text-brand"
      style={{ border: '1px solid rgb(var(--line))', background: 'rgb(var(--card))' }}>
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>{children}</svg>
    </button>
  );
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

async function dataUrlToPngBytes(dataUrl: string): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const ctx = c.getContext('2d');
      if (!ctx) return reject(new Error('canvas ctx'));
      ctx.drawImage(img, 0, 0);
      c.toBlob(async (b) => {
        if (!b) return reject(new Error('no blob'));
        const ab = await b.arrayBuffer();
        resolve(new Uint8Array(ab));
      }, 'image/png');
    };
    img.onerror = () => reject(new Error('image load'));
    img.src = dataUrl;
  });
}

// =============================================================
// ----- Page Editor (modal) ------------------------------------
// =============================================================

interface EditorProps {
  page: PageItem;
  docBytes: ArrayBuffer;
  onClose: () => void;
  onSave: (annots: Annot[]) => void;
  onClear: () => void;
}

type Tool = 'select' | 'text' | 'draw' | 'signature' | 'whiteout';

type DragMode = 'move' | 'resize' | 'rect-draw' | 'rotate';
interface DragState {
  mode: DragMode;
  idx: number;            // annotation index (for move/resize) or -1 for rect-draw
  startNX: number;
  startNY: number;
  startAnnot: Annot | null;
}

function PageEditor({ page, docBytes, onClose, onSave, onClear }: EditorProps) {
  const [bgUrl, setBgUrl] = useState<string | null>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [annots, setAnnots] = useState<Annot[]>(page.annots);
  const [tool, setTool] = useState<Tool>('text');
  const [color, setColor] = useState('#ef4444');
  const [textSize, setTextSize] = useState(18);
  const [thickness, setThickness] = useState(2);

  // Text styling
  const [fontFam, setFontFam] = useState<FontFam>('helvetica');
  const [bold, setBold]       = useState(false);
  const [italic, setItalic]   = useState(false);

  // Inline text editor state. editIdx === null → new; otherwise replace at index.
  const [inline, setInline] = useState<{ nx: number; ny: number; value: string; editIdx: number | null } | null>(null);

  // Selection + drag
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const dragRef = useRef<DragState | null>(null);

  // Signature image (data URL) loaded from upload
  const [signature, setSignature] = useState<string | null>(null);
  const [sigSizePct, setSigSizePct] = useState(20); // % of page width when stamped

  const drawingRef = useRef<DrawAnnot | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const inlineInputRef = useRef<HTMLInputElement | null>(null);

  // Render the page background at high scale on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc =
        `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
      const pdf = await pdfjs.getDocument({ data: docBytes.slice(0) }).promise;
      const pg = await pdf.getPage(page.srcPageIndex + 1);
      const viewport = pg.getViewport({ scale: 1.6 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      await pg.render({ canvasContext: ctx, viewport }).promise;
      if (cancelled) return;
      setBgUrl(canvas.toDataURL('image/png'));
      setSize({ w: viewport.width, h: viewport.height });
    })();
    return () => { cancelled = true; };
  }, [docBytes, page.srcPageIndex]);

  // Auto-focus inline input when it appears
  useEffect(() => {
    if (inline) inlineInputRef.current?.focus();
  }, [inline]);

  function pointFromEvent(e: React.MouseEvent | React.PointerEvent) {
    const el = stageRef.current;
    if (!el) return { nx: 0, ny: 0 };
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    return { nx: Math.max(0, Math.min(1, nx)), ny: Math.max(0, Math.min(1, ny)) };
  }

  // Estimate text bounding box in normalized coords. Used for hit testing + selection rect.
  function textBox(a: TextAnnot) {
    const cw = (a.value.length || 1) * a.size * 0.55; // canvas-space pixels
    const ch = a.size * 1.05;
    return {
      nw: cw / Math.max(1, size.w),
      nh: ch / Math.max(1, size.h),
    };
  }

  function hitTest(nx: number, ny: number): number | null {
    // Iterate in reverse so topmost wins
    for (let i = annots.length - 1; i >= 0; i--) {
      const a = annots[i];
      if (a.kind === 'image' || a.kind === 'rect') {
        if (nx >= a.nx && nx <= a.nx + a.nw && ny >= a.ny && ny <= a.ny + a.nh) return i;
      } else if (a.kind === 'text') {
        const { nw, nh } = textBox(a);
        if (nx >= a.nx && nx <= a.nx + nw && ny >= a.ny && ny <= a.ny + nh) return i;
      }
    }
    return null;
  }

  function bboxOf(a: Annot): { nx: number; ny: number; nw: number; nh: number } | null {
    if (a.kind === 'image' || a.kind === 'rect') return { nx: a.nx, ny: a.ny, nw: a.nw, nh: a.nh };
    if (a.kind === 'text') { const tb = textBox(a); return { nx: a.nx, ny: a.ny, nw: tb.nw, nh: tb.nh }; }
    return null;
  }

  function onStageClick(e: React.MouseEvent) {
    // Ignore if any drag is in progress
    if (drawingRef.current || dragRef.current) return;

    // Select mode: hit test → select or clear
    if (tool === 'select') {
      const { nx, ny } = pointFromEvent(e);
      const idx = hitTest(nx, ny);
      setSelectedIdx(idx);
      return;
    }

    if (tool === 'text') {
      commitInline();
      const { nx, ny } = pointFromEvent(e);
      setInline({ nx, ny, value: '', editIdx: null });
      return;
    }

    if (tool === 'signature' && signature) {
      const { nx, ny } = pointFromEvent(e);
      const img = new Image();
      img.onload = () => {
        const ar = img.naturalHeight / img.naturalWidth;
        const nw = sigSizePct / 100;
        const nh = nw * ar * (size.w / size.h);
        setAnnots((arr) => {
          const next = [...arr, { kind: 'image', nx, ny, nw, nh, dataUrl: signature, rotation: 0 } as ImageAnnot];
          setSelectedIdx(next.length - 1);
          return next;
        });
        // Place once: switch to select so further clicks don't drop more copies
        setTool('select');
      };
      img.src = signature;
    }
  }

  function commitInline() {
    if (!inline) return;
    const v = inline.value;
    const editIdx = inline.editIdx;
    if (editIdx !== null) {
      // Editing existing text: replace or delete if empty
      setAnnots((arr) => {
        const next = arr.slice();
        if (!v.trim().length) next.splice(editIdx, 1);
        else {
          const cur = next[editIdx];
          if (cur && cur.kind === 'text') {
            next[editIdx] = { ...cur, value: v, size: textSize, color, font: fontFam, bold, italic };
          }
        }
        return next;
      });
    } else if (v.trim().length) {
      setAnnots((arr) => [...arr, {
        kind: 'text', nx: inline.nx, ny: inline.ny, value: v,
        size: textSize, color, font: fontFam, bold, italic,
      }]);
    }
    setInline(null);
  }

  function onPointerDown(e: React.PointerEvent) {
    if (inline) return; // let inline input handle its own pointer events

    // Draw tool
    if (tool === 'draw') {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      const p = pointFromEvent(e);
      drawingRef.current = { kind: 'draw', points: [p], color, thickness };
      setSelectedIdx(null);
      return;
    }

    // Whiteout (drag to draw white rect over existing text)
    if (tool === 'whiteout') {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      const p = pointFromEvent(e);
      setAnnots((arr) => {
        const next = [...arr, { kind: 'rect', nx: p.nx, ny: p.ny, nw: 0.0001, nh: 0.0001, fill: '#ffffff' } as RectAnnot];
        dragRef.current = { mode: 'rect-draw', idx: next.length - 1, startNX: p.nx, startNY: p.ny, startAnnot: null };
        return next;
      });
      return;
    }

    // Select-mode: hit-test for move/resize
    if (tool === 'select') {
      const p = pointFromEvent(e);

      // Resize handle check if something selected
      if (selectedIdx !== null) {
        const sel = annots[selectedIdx];
        const bb = bboxOf(sel);
        if (bb) {
          const dx = (p.nx - (bb.nx + bb.nw)) * size.w;
          const dy = (p.ny - (bb.ny + bb.nh)) * size.h;
          if (Math.hypot(dx, dy) * 1 < 16) {
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            dragRef.current = { mode: 'resize', idx: selectedIdx, startNX: p.nx, startNY: p.ny, startAnnot: { ...sel } as Annot };
            return;
          }
        }
      }

      // Otherwise hit-test for move
      const idx = hitTest(p.nx, p.ny);
      setSelectedIdx(idx);
      if (idx !== null) {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        dragRef.current = { mode: 'move', idx, startNX: p.nx, startNY: p.ny, startAnnot: { ...annots[idx] } as Annot };
      }
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    // Draw stroke
    if (drawingRef.current) {
      const p = pointFromEvent(e);
      drawingRef.current.points.push(p);
      setAnnots((arr) => arr.slice());
      return;
    }
    const d = dragRef.current;
    if (!d) return;

    const p = pointFromEvent(e);
    const dx = p.nx - d.startNX;
    const dy = p.ny - d.startNY;

    setAnnots((arr) => {
      const next = arr.slice();
      const a = d.mode === 'rect-draw' ? next[d.idx] : (d.startAnnot as Annot);

      if (d.mode === 'rect-draw') {
        if (!a || a.kind !== 'rect') return arr;
        const w = p.nx - d.startNX;
        const h = p.ny - d.startNY;
        const r: RectAnnot = {
          ...a,
          nx: Math.min(d.startNX, p.nx),
          ny: Math.min(d.startNY, p.ny),
          nw: Math.abs(w),
          nh: Math.abs(h),
        };
        next[d.idx] = r;
      } else if (d.mode === 'move') {
        if (a.kind === 'image' || a.kind === 'rect') {
          next[d.idx] = { ...a, nx: a.nx + dx, ny: a.ny + dy };
        } else if (a.kind === 'text') {
          next[d.idx] = { ...a, nx: a.nx + dx, ny: a.ny + dy };
        } else if (a.kind === 'draw') {
          next[d.idx] = { ...a, points: a.points.map((q) => ({ nx: q.nx + dx, ny: q.ny + dy })) };
        }
      } else if (d.mode === 'resize') {
        if (a.kind === 'image' || a.kind === 'rect') {
          const newNw = Math.max(0.02, a.nw + dx);
          const newNh = Math.max(0.02, a.nh + dy);
          next[d.idx] = { ...a, nw: newNw, nh: newNh };
        } else if (a.kind === 'text') {
          // Resize text by scaling size proportional to width drag
          const tb = textBox(a);
          const ratio = Math.max(0.25, (tb.nw + dx) / Math.max(0.001, tb.nw));
          const newSize = Math.max(6, Math.min(200, Math.round(a.size * ratio)));
          next[d.idx] = { ...a, size: newSize };
        }
      } else if (d.mode === 'rotate') {
        // Compute angle from annotation center to current pointer in screen space.
        const bb = bboxOf(a);
        if (!bb) return arr;
        const cxNX = bb.nx + bb.nw / 2;
        const cyNY = bb.ny + bb.nh / 2;
        // Convert to pixel space using current canvas size for angle accuracy
        const dxPx = (p.nx - cxNX) * size.w;
        const dyPx = (p.ny - cyNY) * size.h;
        let deg = Math.atan2(dyPx, dxPx) * 180 / Math.PI + 90; // 0 = up
        if (deg < 0) deg += 360;
        if (a.kind !== 'draw') next[d.idx] = { ...a, rotation: Math.round(deg) };
      }
      return next;
    });
  }

  function onPointerUp() {
    if (drawingRef.current) {
      const finished = drawingRef.current;
      drawingRef.current = null;
      if (finished.points.length >= 2) {
        setAnnots((arr) => [...arr, finished]);
      }
      return;
    }
    const d = dragRef.current;
    dragRef.current = null;
    if (!d) return;

    // For whiteout rect-draw: open inline editor inside the new rect to replace text
    if (d.mode === 'rect-draw') {
      const rect = annots[d.idx];
      if (rect && rect.kind === 'rect' && rect.nw > 0.005 && rect.nh > 0.005) {
        setSelectedIdx(d.idx);
        // Inline editor at rect origin so user can type replacement text
        setInline({ nx: rect.nx + 0.005, ny: rect.ny + 0.005, value: '', editIdx: null });
        setTool('text');
      } else if (rect && rect.kind === 'rect') {
        // Drop tiny rects accidentally drawn
        setAnnots((arr) => arr.filter((_, i) => i !== d.idx));
      }
    }
  }

  function onTextDoubleClick(idx: number, e: React.MouseEvent) {
    e.stopPropagation();
    const a = annots[idx];
    if (!a || a.kind !== 'text') return;
    setTool('text');
    setSelectedIdx(idx);
    // Mirror style controls from the selected text
    setFontFam(a.font);
    setBold(a.bold);
    setItalic(a.italic);
    setTextSize(a.size);
    setColor(a.color);
    setInline({ nx: a.nx, ny: a.ny, value: a.value, editIdx: idx });
  }

  function deleteSelected() {
    if (selectedIdx === null) return;
    setAnnots((arr) => arr.filter((_, i) => i !== selectedIdx));
    setSelectedIdx(null);
  }

  function onSignatureFile(file: File) {
    if (file.size > 5 * 1024 * 1024) { toast.error('Signature too large (>5 MB)'); return; }
    const reader = new FileReader();
    reader.onload = () => { setSignature(reader.result as string); setTool('signature'); };
    reader.onerror = () => toast.error('Could not read file');
    reader.readAsDataURL(file);
  }

  function undo() {
    setAnnots((arr) => arr.slice(0, -1));
  }
  function clearAll() {
    setAnnots([]);
    onClear();
  }

  function handleSave() {
    commitInline();
    onSave(annots);
  }

  const liveDraw = drawingRef.current;
  const activeFontCss = FONT_FAMILIES.find((f) => f.id === fontFam)!.css;

  // When a text annotation is selected, prefer to apply style edits directly to it.
  const selectedTextIdx = selectedIdx !== null && annots[selectedIdx]?.kind === 'text' ? selectedIdx : null;

  // Wrapped setters: if a text annotation is selected, mutate it; always also store as default for next placement.
  function setColorSmart(c: string) {
    setColor(c);
    if (selectedTextIdx !== null) updateSelected({ color: c });
  }
  function setFontFamSmart(f: FontFam) {
    setFontFam(f);
    if (selectedTextIdx !== null) updateSelected({ font: f });
  }
  function setBoldSmart(v: boolean) {
    setBold(v);
    if (selectedTextIdx !== null) updateSelected({ bold: v });
  }
  function setItalicSmart(v: boolean) {
    setItalic(v);
    if (selectedTextIdx !== null) updateSelected({ italic: v });
  }
  function setTextSizeSmart(v: number) {
    setTextSize(v);
    if (selectedTextIdx !== null) updateSelected({ size: v });
  }

  function updateSelected(patch: Partial<TextAnnot>) {
    if (selectedTextIdx === null) return;
    setAnnots((arr) => {
      const next = arr.slice();
      const cur = next[selectedTextIdx];
      if (cur && cur.kind === 'text') next[selectedTextIdx] = { ...cur, ...patch };
      return next;
    });
  }

  function rotateSelected(deltaDeg: number) {
    if (selectedIdx === null) return;
    setAnnots((arr) => {
      const next = arr.slice();
      const a = next[selectedIdx];
      if (!a || a.kind === 'draw') return arr;
      const cur = a.rotation ?? 0;
      next[selectedIdx] = { ...a, rotation: (cur + deltaDeg + 360) % 360 };
      return next;
    });
  }

  // When the selection changes to a text annotation, sync toolbar values from it.
  useEffect(() => {
    if (selectedTextIdx === null) return;
    const a = annots[selectedTextIdx];
    if (!a || a.kind !== 'text') return;
    setFontFam(a.font); setBold(a.bold); setItalic(a.italic);
    setTextSize(a.size); setColor(a.color);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTextIdx]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'rgba(0,0,0,0.85)' }}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 px-4 py-3" style={{ background: 'rgb(var(--card))', borderBottom: '1px solid rgb(var(--line))' }}>
        <p className="text-sm font-semibold mr-1">Edit page {page.srcPageIndex + 1}</p>

        <div className="flex items-center gap-1">
          <ToolBtn active={tool === 'select'}    onClick={() => setTool('select')}    label="Select">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l7 17 2.5-7.5L20 10z" />
          </ToolBtn>
          <ToolBtn active={tool === 'text'}      onClick={() => setTool('text')}      label="Add text (click on page)">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4h16M12 4v16" />
          </ToolBtn>
          <ToolBtn active={tool === 'draw'}      onClick={() => setTool('draw')}      label="Draw (drag on page)">
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </ToolBtn>
          <ToolBtn active={tool === 'whiteout'}  onClick={() => setTool('whiteout')}  label="Replace existing text (drag a white box over it, then type)">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4h16v16H4z M8 12h8" />
          </ToolBtn>
          <label title="Upload signature" className="inline-flex w-9 h-9 items-center justify-center rounded-md cursor-pointer" style={{ background: signature ? 'linear-gradient(135deg, #18B6C6 0%, #08777C 100%)' : 'rgb(var(--card))', border: signature ? '1px solid transparent' : '1px solid rgb(var(--line))', color: signature ? '#fff' : 'rgb(var(--ink-soft))' }}>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onSignatureFile(f); e.target.value = ''; }} />
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 17l6-6 4 4 8-8M3 17v4h4" />
            </svg>
          </label>
        </div>

        {/* Color */}
        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>Color</span>
          <input type="color" value={color} onChange={(e) => setColorSmart(e.target.value)} className="w-9 h-9 rounded-md border" style={{ borderColor: 'rgb(var(--line))' }} />
        </div>

        {/* Text-specific controls — also visible whenever a text annotation is selected, so
            font / size / style can be edited after placement. */}
        {(tool === 'text' || selectedTextIdx !== null) && (
          <>
            <div className="flex items-center gap-1.5">
              <span className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>Font</span>
              <select value={fontFam} onChange={(e) => setFontFamSmart(e.target.value as FontFam)} className="input-base text-xs h-9 py-1">
                {FONT_FAMILIES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>Size</span>
              <input type="number" min={8} max={144} value={textSize} onChange={(e) => setTextSizeSmart(Math.max(8, Math.min(144, parseInt(e.target.value) || 18)))} className="input-base text-xs h-9 w-16" />
            </div>
            <div className="flex items-center gap-1">
              <StyleBtn active={bold}   onClick={() => setBoldSmart(!bold)}     label="Bold">B</StyleBtn>
              <StyleBtn active={italic} onClick={() => setItalicSmart(!italic)} label="Italic" italic>I</StyleBtn>
            </div>
          </>
        )}

        {/* Rotation controls — visible when a rotatable annotation is selected */}
        {selectedIdx !== null && annots[selectedIdx] && annots[selectedIdx].kind !== 'draw' && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>Rotate</span>
            <button onClick={() => rotateSelected(-15)} className="btn-ghost text-xs px-2 py-1.5" title="Rotate -15°">⟲</button>
            <button onClick={() => rotateSelected(-90)} className="btn-ghost text-xs px-2 py-1.5" title="Rotate -90°">-90°</button>
            <button onClick={() => rotateSelected(90)}  className="btn-ghost text-xs px-2 py-1.5" title="Rotate +90°">+90°</button>
            <button onClick={() => rotateSelected(15)}  className="btn-ghost text-xs px-2 py-1.5" title="Rotate +15°">⟳</button>
          </div>
        )}

        {/* Draw-specific */}
        {tool === 'draw' && (
          <div className="flex items-center gap-2">
            <span className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>Width {thickness}px</span>
            <input type="range" min={1} max={12} value={thickness} onChange={(e) => setThickness(parseInt(e.target.value))} />
          </div>
        )}

        {/* Signature-specific */}
        {tool === 'signature' && (
          <div className="flex items-center gap-2">
            {signature && <img src={signature} alt="" className="h-8 rounded bg-white border" style={{ borderColor: 'rgb(var(--line))' }} />}
            <span className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>Size {sigSizePct}%</span>
            <input type="range" min={5} max={60} value={sigSizePct} onChange={(e) => setSigSizePct(parseInt(e.target.value))} />
            {!signature && <span className="text-xs text-amber-600">Upload a signature image first ↑</span>}
            {signature && <span className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>Click on page to stamp</span>}
          </div>
        )}

        <div className="ml-auto flex items-center gap-2">
          {selectedIdx !== null && (
            <button onClick={deleteSelected} className="text-xs font-semibold px-3 py-2 rounded-lg" style={{ background: 'rgba(239,68,68,0.10)', color: '#dc2626', border: '1px solid rgba(239,68,68,0.25)' }}>
              Delete selected
            </button>
          )}
          <button onClick={undo}     disabled={!annots.length}                          className="btn-ghost text-xs disabled:opacity-40">Undo</button>
          <button onClick={clearAll} disabled={!annots.length}                          className="btn-ghost text-xs disabled:opacity-40">Clear page</button>
          <button onClick={onClose}                                                     className="btn-ghost text-xs">Cancel</button>
          <button onClick={handleSave}                                                  className="btn-brand text-sm">Save edits</button>
        </div>
      </div>

      {/* Canvas stage */}
      <div className="flex-1 overflow-auto p-4 flex items-start justify-center">
        {!bgUrl ? (
          <p className="text-white text-sm mt-10">Rendering page…</p>
        ) : (
          <div
            ref={stageRef}
            className="relative inline-block bg-white shadow-2xl"
            style={{
              width: Math.min(size.w, 900),
              aspectRatio: `${size.w} / ${size.h}`,
              transform: `rotate(${page.rotation}deg)`,
              cursor: tool === 'text' ? 'text' : tool === 'draw' ? 'crosshair' : tool === 'whiteout' ? 'crosshair' : tool === 'signature' ? 'copy' : 'default',
            }}
            onClick={onStageClick}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <img src={bgUrl} alt="" className="absolute inset-0 w-full h-full pointer-events-none select-none" draggable={false} />

            {/* All annotations rendered in z-order */}
            {annots.map((a, idx) => {
              const rot = (a as { rotation?: number }).rotation ?? 0;
              if (a.kind === 'rect') {
                return (
                  <div key={'r' + idx}
                    className="absolute pointer-events-none"
                    style={{
                      left:   `${a.nx * 100}%`,
                      top:    `${a.ny * 100}%`,
                      width:  `${a.nw * 100}%`,
                      height: `${a.nh * 100}%`,
                      background: a.fill,
                      transform: rot ? `rotate(${rot}deg)` : undefined,
                      transformOrigin: '50% 50%',
                    }} />
                );
              }
              if (a.kind === 'image') {
                return (
                  <img key={'i' + idx}
                    src={a.dataUrl}
                    alt=""
                    className="absolute pointer-events-none select-none"
                    draggable={false}
                    style={{
                      left:   `${a.nx * 100}%`,
                      top:    `${a.ny * 100}%`,
                      width:  `${a.nw * 100}%`,
                      height: `${a.nh * 100}%`,
                      objectFit: 'contain',
                      transform: rot ? `rotate(${rot}deg)` : undefined,
                      transformOrigin: '50% 50%',
                    }} />
                );
              }
              if (a.kind === 'text') {
                if (inline?.editIdx === idx) return null;
                return (
                  <span key={'t' + idx}
                    className="absolute whitespace-pre"
                    style={{
                      left: `${a.nx * 100}%`,
                      top:  `${a.ny * 100}%`,
                      color: a.color,
                      fontSize: a.size,
                      fontFamily: FONT_FAMILIES.find((f) => f.id === a.font)?.css ?? FONT_FAMILIES[0].css,
                      fontWeight: a.bold ? 700 : 400,
                      fontStyle: a.italic ? 'italic' : 'normal',
                      lineHeight: 1,
                      pointerEvents: tool === 'select' ? 'auto' : 'none',
                      cursor: tool === 'select' ? 'move' : 'default',
                      transform: rot ? `rotate(${rot}deg)` : undefined,
                      transformOrigin: '50% 50%',
                    }}
                    onDoubleClick={(e) => onTextDoubleClick(idx, e)}
                  >{a.value}</span>
                );
              }
              return null;
            })}

            {/* Selection box + resize + rotate handles */}
            {selectedIdx !== null && annots[selectedIdx] && (() => {
              const a = annots[selectedIdx];
              const bb = bboxOf(a);
              if (!bb) return null;
              const rot = (a as { rotation?: number }).rotation ?? 0;
              const supportsRotate = a.kind !== 'draw';
              return (
                <div className="absolute pointer-events-none"
                  style={{
                    left:   `${bb.nx * 100}%`,
                    top:    `${bb.ny * 100}%`,
                    width:  `${bb.nw * 100}%`,
                    height: `${bb.nh * 100}%`,
                    transform: rot ? `rotate(${rot}deg)` : undefined,
                    transformOrigin: '50% 50%',
                  }}>
                  <div className="absolute inset-0" style={{ outline: '1.5px dashed #18B6C6', outlineOffset: 1 }} />
                  <div
                    title="Drag to resize"
                    onPointerDown={(e) => {
                      if (tool !== 'select') return;
                      e.stopPropagation();
                      (e.target as HTMLElement).setPointerCapture(e.pointerId);
                      const p = pointFromEvent(e as unknown as React.PointerEvent);
                      dragRef.current = { mode: 'resize', idx: selectedIdx, startNX: p.nx, startNY: p.ny, startAnnot: { ...a } as Annot };
                    }}
                    style={{
                      position: 'absolute',
                      right: -7, bottom: -7,
                      width: 14, height: 14,
                      background: '#18B6C6',
                      border: '2px solid #fff',
                      borderRadius: 3,
                      cursor: 'nwse-resize',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
                      pointerEvents: 'auto',
                    }}
                  />
                  {supportsRotate && (
                    <div
                      title="Drag to rotate"
                      onPointerDown={(e) => {
                        if (tool !== 'select') return;
                        e.stopPropagation();
                        (e.target as HTMLElement).setPointerCapture(e.pointerId);
                        dragRef.current = { mode: 'rotate', idx: selectedIdx, startNX: 0, startNY: 0, startAnnot: { ...a } as Annot };
                      }}
                      style={{
                        position: 'absolute',
                        left: '50%', top: -28,
                        width: 16, height: 16,
                        transform: 'translateX(-50%)',
                        background: '#18B6C6',
                        border: '2px solid #fff',
                        borderRadius: 9999,
                        cursor: 'grab',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
                        pointerEvents: 'auto',
                      }}
                    />
                  )}
                </div>
              );
            })()}

            {/* Inline text editor (replaces prompt) */}
            {inline && (
              <input
                ref={inlineInputRef}
                type="text"
                value={inline.value}
                onChange={(e) => setInline({ ...inline, value: e.target.value })}
                onBlur={commitInline}
                onKeyDown={(e) => {
                  if (e.key === 'Enter')  { e.preventDefault(); commitInline(); }
                  if (e.key === 'Escape') { setInline(null); }
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                placeholder="Type text…"
                className="absolute outline-none px-1"
                style={{
                  left: `${inline.nx * 100}%`,
                  top:  `${inline.ny * 100}%`,
                  color,
                  fontSize: textSize,
                  fontFamily: activeFontCss,
                  fontWeight: bold ? 700 : 400,
                  fontStyle: italic ? 'italic' : 'normal',
                  lineHeight: 1,
                  minWidth: 80,
                  background: 'rgba(255,255,255,0.85)',
                  border: '1px dashed #18B6C6',
                  borderRadius: 2,
                }}
              />
            )}

            {/* Drawn annotations as SVG */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1 1" preserveAspectRatio="none">
              {annots.filter((a): a is DrawAnnot => a.kind === 'draw').map((a, i) => (
                <polyline
                  key={'d' + i}
                  points={a.points.map((p) => `${p.nx},${p.ny}`).join(' ')}
                  fill="none"
                  stroke={a.color}
                  strokeWidth={a.thickness / Math.max(size.w, size.h)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  style={{ strokeWidth: a.thickness }}
                />
              ))}
              {liveDraw && liveDraw.points.length > 1 && (
                <polyline
                  points={liveDraw.points.map((p) => `${p.nx},${p.ny}`).join(' ')}
                  fill="none"
                  stroke={liveDraw.color}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  style={{ strokeWidth: liveDraw.thickness }}
                />
              )}
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}

function StyleBtn({ active, onClick, label, italic, children }: { active: boolean; onClick: () => void; label: string; italic?: boolean; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className="inline-flex w-9 h-9 items-center justify-center rounded-md transition font-bold text-sm"
      style={active
        ? { backgroundImage: 'linear-gradient(135deg, #18B6C6 0%, #08777C 100%)', color: '#fff', border: '1px solid transparent', fontStyle: italic ? 'italic' : 'normal' }
        : { background: 'rgb(var(--card))', border: '1px solid rgb(var(--line))', color: 'rgb(var(--ink-soft))', fontStyle: italic ? 'italic' : 'normal' }}
    >
      {children}
    </button>
  );
}

function ToolBtn({ active, onClick, label, children }: { active: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`inline-flex w-9 h-9 items-center justify-center rounded-md transition ${active ? 'text-white' : ''}`}
      style={active
        ? { backgroundImage: 'linear-gradient(135deg, #18B6C6 0%, #08777C 100%)', border: '1px solid transparent' }
        : { background: 'rgb(var(--card))', border: '1px solid rgb(var(--line))', color: 'rgb(var(--ink-soft))' }}
    >
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>{children}</svg>
    </button>
  );
}

export type _UsedPdfEditorTypes = SrcDoc;
