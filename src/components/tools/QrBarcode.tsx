'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from '@/components/Toast';

type Mode = 'url' | 'text' | 'wifi' | 'whatsapp' | 'email' | 'barcode';

interface QrOpts {
  margin: number;
  size: number;
  dark: string;
  light: string;
  ecLevel: 'L' | 'M' | 'Q' | 'H';
}

interface LogoOpts {
  dataUrl: string;
  sizePct: number;     // % of QR width
  padPct: number;      // % of QR width — white pad around logo
  rounded: boolean;
}

const BARCODE_FORMATS = [
  'CODE128', 'CODE39', 'EAN13', 'EAN8', 'UPC', 'ITF14', 'MSI', 'pharmacode', 'codabar',
];

interface FormatGuide {
  hint: string;
  example: string;
  validate: (v: string) => string | null; // returns error msg or null
}

const FORMAT_GUIDE: Record<string, FormatGuide> = {
  CODE128: {
    hint: 'Any ASCII characters (letters, digits, symbols). Best general-purpose 1D format.',
    example: 'FLOW-TOOLKIT-2026',
    validate: (v) => v.length ? null : 'Enter at least one character',
  },
  CODE39: {
    hint: 'Uppercase A–Z, digits 0–9, and these symbols: - . space $ / + %',
    example: 'FLOWTOOLKIT 2026',
    validate: (v) => /^[A-Z0-9\-. $/+%]+$/.test(v) ? null : 'Only uppercase A–Z, 0–9, and - . space $ / + % allowed',
  },
  EAN13: {
    hint: 'Exactly 12 digits (13th check digit is added automatically).',
    example: '012345678905',
    validate: (v) => /^\d{12}$/.test(v) ? null : 'Need exactly 12 digits',
  },
  EAN8: {
    hint: 'Exactly 7 digits (8th check digit is added automatically).',
    example: '1234567',
    validate: (v) => /^\d{7}$/.test(v) ? null : 'Need exactly 7 digits',
  },
  UPC: {
    hint: 'Exactly 11 digits (12th check digit is added automatically). UPC-A format.',
    example: '01234567890',
    validate: (v) => /^\d{11}$/.test(v) ? null : 'Need exactly 11 digits',
  },
  ITF14: {
    hint: 'Exactly 13 digits (14th check digit is added automatically). Used on shipping cartons.',
    example: '1234567890123',
    validate: (v) => /^\d{13}$/.test(v) ? null : 'Need exactly 13 digits',
  },
  MSI: {
    hint: 'Digits only (0–9). Often used on warehouse shelves.',
    example: '1234567890',
    validate: (v) => /^\d+$/.test(v) ? null : 'Digits only (0–9)',
  },
  pharmacode: {
    hint: 'A single integer between 3 and 131070 — used on pharmaceutical packaging.',
    example: '1234',
    validate: (v) => {
      const n = parseInt(v, 10);
      if (!/^\d+$/.test(v)) return 'Must be a whole number';
      if (n < 3 || n > 131070) return 'Number must be between 3 and 131070';
      return null;
    },
  },
  codabar: {
    hint: 'Digits 0–9 and the symbols - $ : / . +. Optionally start and end with A, B, C, or D.',
    example: 'A1234567B',
    validate: (v) => /^[A-D]?[0-9\-$:/.+]+[A-D]?$/.test(v) ? null : 'Only 0–9 and - $ : / . + (optional A–D start/end)',
  },
};

function wifiPayload(ssid: string, password: string, encryption: 'WPA' | 'WEP' | 'nopass', hidden: boolean) {
  const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
  const T = encryption === 'nopass' ? 'nopass' : encryption;
  const P = encryption === 'nopass' ? '' : `P:${esc(password)};`;
  const H = hidden ? 'H:true;' : '';
  return `WIFI:T:${T};S:${esc(ssid)};${P}${H};`;
}

function waPayload(phone: string, text: string) {
  const p = phone.replace(/[^\d+]/g, '');
  return `https://wa.me/${p.replace(/^\+/, '')}?text=${encodeURIComponent(text)}`;
}

function mailtoPayload(to: string, subject: string, body: string) {
  const q: string[] = [];
  if (subject) q.push(`subject=${encodeURIComponent(subject)}`);
  if (body)    q.push(`body=${encodeURIComponent(body)}`);
  return `mailto:${to}${q.length ? '?' + q.join('&') : ''}`;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load logo image'));
    img.src = src;
  });
}

async function compositePng(qrDataUrl: string, logo: LogoOpts | null, size: number): Promise<string> {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return qrDataUrl;
  const qr = await loadImg(qrDataUrl);
  ctx.drawImage(qr, 0, 0, size, size);
  if (logo) {
    const img = await loadImg(logo.dataUrl);
    const lw = Math.round(size * (logo.sizePct / 100));
    const pad = Math.round(size * (logo.padPct / 100));
    const box = lw + pad * 2;
    const x = (size - box) / 2;
    const y = (size - box) / 2;

    // White pad backdrop
    ctx.fillStyle = '#ffffff';
    if (logo.rounded) {
      const r = Math.min(box / 2, 16);
      roundRect(ctx, x, y, box, box, r);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, box, box);
    }

    // Logo
    if (logo.rounded) {
      ctx.save();
      const r = Math.min(lw / 2, 12);
      roundRect(ctx, x + pad, y + pad, lw, lw, r);
      ctx.clip();
      ctx.drawImage(img, x + pad, y + pad, lw, lw);
      ctx.restore();
    } else {
      ctx.drawImage(img, x + pad, y + pad, lw, lw);
    }
  }
  return c.toDataURL('image/png');
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y,     x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x,     y + h, r);
  ctx.arcTo(x,     y + h, x,     y,     r);
  ctx.arcTo(x,     y,     x + w, y,     r);
  ctx.closePath();
}

function compositeSvg(qrSvgStr: string, logo: LogoOpts | null): string {
  if (!logo) return qrSvgStr;
  const parser = new DOMParser();
  const doc = parser.parseFromString(qrSvgStr, 'image/svg+xml');
  const svg = doc.documentElement;
  // qr svg uses viewBox "0 0 width height" — use that to position
  const vb = (svg.getAttribute('viewBox') || '0 0 100 100').split(/\s+/).map(parseFloat);
  const w = vb[2] || 100;
  const lw = w * (logo.sizePct / 100);
  const pad = w * (logo.padPct / 100);
  const box = lw + pad * 2;
  const x = (w - box) / 2;
  const y = (w - box) / 2;

  const ns = 'http://www.w3.org/2000/svg';
  const r = logo.rounded ? Math.min(box / 2, w * 0.04) : 0;

  const padRect = doc.createElementNS(ns, 'rect');
  padRect.setAttribute('x', String(x));
  padRect.setAttribute('y', String(y));
  padRect.setAttribute('width',  String(box));
  padRect.setAttribute('height', String(box));
  padRect.setAttribute('fill', '#ffffff');
  if (r) { padRect.setAttribute('rx', String(r)); padRect.setAttribute('ry', String(r)); }
  svg.appendChild(padRect);

  const image = doc.createElementNS(ns, 'image');
  image.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', logo.dataUrl);
  image.setAttribute('href', logo.dataUrl);
  image.setAttribute('x', String(x + pad));
  image.setAttribute('y', String(y + pad));
  image.setAttribute('width',  String(lw));
  image.setAttribute('height', String(lw));
  image.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  if (logo.rounded) {
    // Clip via clipPath
    const cpId = 'logo-clip-' + Math.random().toString(36).slice(2, 8);
    const cp = doc.createElementNS(ns, 'clipPath');
    cp.setAttribute('id', cpId);
    const clipRect = doc.createElementNS(ns, 'rect');
    clipRect.setAttribute('x', String(x + pad));
    clipRect.setAttribute('y', String(y + pad));
    clipRect.setAttribute('width',  String(lw));
    clipRect.setAttribute('height', String(lw));
    clipRect.setAttribute('rx', String(Math.min(lw / 2, w * 0.03)));
    clipRect.setAttribute('ry', String(Math.min(lw / 2, w * 0.03)));
    cp.appendChild(clipRect);
    let defs = svg.querySelector('defs');
    if (!defs) {
      defs = doc.createElementNS(ns, 'defs');
      svg.insertBefore(defs, svg.firstChild);
    }
    defs.appendChild(cp);
    image.setAttribute('clip-path', `url(#${cpId})`);
  }
  svg.appendChild(image);

  return new XMLSerializer().serializeToString(svg);
}

export function QrBarcode() {
  const [mode, setMode] = useState<Mode>('url');
  const [opts, setOpts] = useState<QrOpts>({ margin: 2, size: 320, dark: '#0B0F14', light: '#FFFFFF', ecLevel: 'H' });

  const [url,  setUrl]  = useState('https://flowtoolkit.tech');
  const [text, setText] = useState('Hello world');

  const [wifiSsid, setWifiSsid] = useState('MyWiFi');
  const [wifiPass, setWifiPass] = useState('');
  const [wifiEnc,  setWifiEnc]  = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);

  const [waPhone, setWaPhone] = useState('+15551234567');
  const [waText,  setWaText]  = useState('Hi!');

  const [mailTo, setMailTo] = useState('hello@example.com');
  const [mailSub, setMailSub] = useState('');
  const [mailBody, setMailBody] = useState('');

  const [bcVal, setBcVal] = useState('FLOWTOOLKIT');
  const [bcFmt, setBcFmt] = useState('CODE128');
  const [bcDisplayValue, setBcDisplayValue] = useState(true);

  // Logo / center image
  const [logoData, setLogoData] = useState<string | null>(null);
  const [logoSize, setLogoSize] = useState(22);  // %
  const [logoPad,  setLogoPad]  = useState(3);   // %
  const [logoRounded, setLogoRounded] = useState(true);

  const [pngUrl, setPngUrl] = useState('');
  const [svgStr, setSvgStr] = useState('');
  const [bcError, setBcError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  function buildQrPayload(): string {
    switch (mode) {
      case 'url':      return url.trim();
      case 'text':     return text;
      case 'wifi':     return wifiPayload(wifiSsid, wifiPass, wifiEnc, wifiHidden);
      case 'whatsapp': return waPayload(waPhone, waText);
      case 'email':    return mailtoPayload(mailTo, mailSub, mailBody);
      default:         return '';
    }
  }

  function onLogoFile(file: File) {
    if (file.size > 5 * 1024 * 1024) { toast.error('Logo too large (>5 MB)'); return; }
    const reader = new FileReader();
    reader.onload = () => setLogoData(reader.result as string);
    reader.onerror = () => toast.error('Could not read logo');
    reader.readAsDataURL(file);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (mode === 'barcode') {
          // Pre-validate to give a precise hint instead of generic "invalid input value"
          const guide = FORMAT_GUIDE[bcFmt];
          const err = guide ? guide.validate(bcVal) : null;
          if (err) {
            if (!cancelled) { setBcError(err); setPngUrl(''); setSvgStr(''); }
            return;
          }
          if (!cancelled) setBcError(null);

          const JsBarcode = (await import('jsbarcode')).default;
          const canvas = canvasRef.current;
          if (!canvas) return;
          try {
            JsBarcode(canvas, bcVal, {
              format: bcFmt, displayValue: bcDisplayValue, margin: 12,
              background: opts.light, lineColor: opts.dark, height: 100,
            });
            const dataUrl = canvas.toDataURL('image/png');
            if (!cancelled) setPngUrl(dataUrl);

            const svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            JsBarcode(svgEl as unknown as HTMLElement, bcVal, {
              format: bcFmt, displayValue: bcDisplayValue, margin: 12,
              background: opts.light, lineColor: opts.dark, height: 100,
            });
            const ser = new XMLSerializer().serializeToString(svgEl);
            if (!cancelled) setSvgStr(ser);
          } catch (e) {
            if (!cancelled) {
              setPngUrl(''); setSvgStr('');
              setBcError((e as Error).message || 'Invalid input for the selected barcode format');
            }
          }
          return;
        }

        const QR = (await import('qrcode')).default;
        const payload = buildQrPayload();
        if (!payload) { setPngUrl(''); setSvgStr(''); return; }

        const baseDataUrl = await QR.toDataURL(payload, {
          margin: opts.margin, width: opts.size,
          color: { dark: opts.dark, light: opts.light },
          errorCorrectionLevel: opts.ecLevel,
        });
        const baseSvg = await QR.toString(payload, {
          type: 'svg', margin: opts.margin, width: opts.size,
          color: { dark: opts.dark, light: opts.light },
          errorCorrectionLevel: opts.ecLevel,
        });
        if (cancelled) return;

        const logo: LogoOpts | null = logoData
          ? { dataUrl: logoData, sizePct: logoSize, padPct: logoPad, rounded: logoRounded }
          : null;

        const finalPng = logo ? await compositePng(baseDataUrl, logo, opts.size) : baseDataUrl;
        const finalSvg = logo ? compositeSvg(baseSvg, logo)                       : baseSvg;
        if (cancelled) return;
        setPngUrl(finalPng);
        setSvgStr(finalSvg);
      } catch (e) {
        if (!cancelled) toast.error((e as Error).message || 'Generation failed');
      }
    })();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, url, text, wifiSsid, wifiPass, wifiEnc, wifiHidden, waPhone, waText, mailTo, mailSub, mailBody, bcVal, bcFmt, bcDisplayValue, opts.size, opts.margin, opts.dark, opts.light, opts.ecLevel, logoData, logoSize, logoPad, logoRounded]);

  function downloadPng() {
    if (!pngUrl) return;
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `${mode}.png`;
    a.click();
  }

  function downloadSvg() {
    if (!svgStr) return;
    const blob = new Blob([svgStr], { type: 'image/svg+xml' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = `${mode}.svg`;
    a.click();
    URL.revokeObjectURL(u);
  }

  const isQr = mode !== 'barcode';

  return (
    <div className="space-y-5">
      <div className="card p-3 flex flex-wrap gap-1.5">
        {([
          ['url',      'URL QR'],
          ['text',     'Text QR'],
          ['wifi',     'WiFi QR'],
          ['whatsapp', 'WhatsApp QR'],
          ['email',    'Email QR'],
          ['barcode',  'Barcode'],
        ] as [Mode, string][]).map(([m, label]) => (
          <button key={m} onClick={() => setMode(m)}
            className={mode === m ? 'btn-brand text-xs px-3 py-1.5' : 'btn-ghost text-xs px-3 py-1.5'}>
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-5">
        {/* Inputs */}
        <div className="card p-5 space-y-4">
          {mode === 'url' && (
            <Field label="URL" value={url} onChange={setUrl} placeholder="https://example.com" />
          )}
          {mode === 'text' && (
            <Textarea label="Text" value={text} onChange={setText} />
          )}
          {mode === 'wifi' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="SSID (network name)" value={wifiSsid} onChange={setWifiSsid} />
                <div>
                  <Label>Encryption</Label>
                  <select value={wifiEnc} onChange={(e) => setWifiEnc(e.target.value as 'WPA' | 'WEP' | 'nopass')} className="input-base w-full">
                    <option value="WPA">WPA / WPA2 / WPA3</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">None (open)</option>
                  </select>
                </div>
              </div>
              {wifiEnc !== 'nopass' && <Field label="Password" value={wifiPass} onChange={setWifiPass} />}
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={wifiHidden} onChange={(e) => setWifiHidden(e.target.checked)} />
                <span className="text-sm">Hidden network</span>
              </label>
            </>
          )}
          {mode === 'whatsapp' && (
            <>
              <Field label="Phone (international, e.g. +15551234567)" value={waPhone} onChange={setWaPhone} />
              <Textarea label="Prefilled message" value={waText} onChange={setWaText} />
            </>
          )}
          {mode === 'email' && (
            <>
              <Field label="To" value={mailTo} onChange={setMailTo} />
              <Field label="Subject" value={mailSub} onChange={setMailSub} />
              <Textarea label="Body" value={mailBody} onChange={setMailBody} />
            </>
          )}
          {mode === 'barcode' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-[2fr_1fr] gap-3">
                <Field label="Value" value={bcVal} onChange={setBcVal} />
                <div>
                  <Label>Format</Label>
                  <select value={bcFmt} onChange={(e) => setBcFmt(e.target.value)} className="input-base w-full">
                    {BARCODE_FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
              </div>

              {/* Per-format hint + example */}
              {FORMAT_GUIDE[bcFmt] && (
                <div className="rounded-lg p-3 text-xs space-y-1.5" style={{ background: 'rgb(var(--bg-soft))', border: '1px solid rgb(var(--line))' }}>
                  <p><span className="font-semibold" style={{ color: 'rgb(var(--ink-soft))' }}>{bcFmt}:</span> <span style={{ color: 'rgb(var(--ink-mute))' }}>{FORMAT_GUIDE[bcFmt].hint}</span></p>
                  <div className="flex items-center gap-2">
                    <span style={{ color: 'rgb(var(--ink-mute))' }}>Example:</span>
                    <code className="font-mono">{FORMAT_GUIDE[bcFmt].example}</code>
                    <button onClick={() => setBcVal(FORMAT_GUIDE[bcFmt].example)} className="ml-auto text-brand text-xs">Use example</button>
                  </div>
                </div>
              )}

              {bcError && (
                <div className="rounded-lg p-3 text-xs" style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.35)', color: '#b91c1c' }}>
                  <span className="font-semibold">Invalid value:</span> {bcError}
                </div>
              )}

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={bcDisplayValue} onChange={(e) => setBcDisplayValue(e.target.checked)} />
                <span className="text-sm">Show value under bars</span>
              </label>
            </>
          )}

          {isQr && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t" style={{ borderColor: 'rgb(var(--line))' }}>
              <div>
                <Label>Size (px)</Label>
                <input type="number" min={128} max={1024} step={16} value={opts.size} onChange={(e) => setOpts({ ...opts, size: parseInt(e.target.value) || 320 })} className="input-base w-full" />
              </div>
              <div>
                <Label>Margin</Label>
                <input type="number" min={0} max={8} value={opts.margin} onChange={(e) => setOpts({ ...opts, margin: parseInt(e.target.value) || 0 })} className="input-base w-full" />
              </div>
              <div>
                <Label>Foreground</Label>
                <input type="color" value={opts.dark} onChange={(e) => setOpts({ ...opts, dark: e.target.value })} className="input-base w-full h-10 p-1" />
              </div>
              <div>
                <Label>Background</Label>
                <input type="color" value={opts.light} onChange={(e) => setOpts({ ...opts, light: e.target.value })} className="input-base w-full h-10 p-1" />
              </div>
              <div className="col-span-2 sm:col-span-4">
                <Label>Error correction</Label>
                <div className="flex flex-wrap gap-1.5 items-center">
                  {(['L', 'M', 'Q', 'H'] as const).map((lv) => (
                    <button key={lv} onClick={() => setOpts({ ...opts, ecLevel: lv })}
                      className={opts.ecLevel === lv ? 'btn-brand text-xs px-3 py-1.5' : 'btn-ghost text-xs px-3 py-1.5'}>
                      {lv}
                    </button>
                  ))}
                  <span className="text-xs ml-2" style={{ color: 'rgb(var(--ink-mute))' }}>
                    L 7% · M 15% · Q 25% · H 30% {logoData && <span className="text-amber-600 font-semibold ml-1">· H recommended with center image</span>}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Center image / logo — QR only */}
          {isQr && (
            <div className="rounded-xl p-4 space-y-3" style={{ background: 'rgb(var(--bg-soft))', border: '1px solid rgb(var(--line))' }}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Center image</p>
                {logoData && (
                  <button onClick={() => setLogoData(null)} className="text-xs text-red-500">Remove</button>
                )}
              </div>

              {!logoData ? (
                <label className="block">
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onLogoFile(f); }} />
                  <span className="btn-ghost cursor-pointer text-xs inline-flex">Upload logo</span>
                  <span className="ml-3 text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>PNG / JPEG / SVG · up to 5 MB</span>
                </label>
              ) : (
                <div className="flex items-center gap-3">
                  <img src={logoData} alt="" className="w-12 h-12 rounded-lg object-cover" style={{ background: '#fff', border: '1px solid rgb(var(--line))' }} />
                  <label className="text-xs text-brand cursor-pointer">
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onLogoFile(f); }} />
                    Replace…
                  </label>
                </div>
              )}

              {logoData && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <Label>Size ({logoSize}%)</Label>
                    <input type="range" min={10} max={35} value={logoSize} onChange={(e) => setLogoSize(parseInt(e.target.value))} className="w-full" />
                  </div>
                  <div>
                    <Label>Padding ({logoPad}%)</Label>
                    <input type="range" min={0} max={8} value={logoPad} onChange={(e) => setLogoPad(parseInt(e.target.value))} className="w-full" />
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer self-end pb-2">
                    <input type="checkbox" checked={logoRounded} onChange={(e) => setLogoRounded(e.target.checked)} />
                    <span className="text-sm">Rounded</span>
                  </label>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Preview */}
        <div className="card p-5 flex flex-col items-center justify-between gap-4 lg:w-[360px]">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgb(var(--ink-mute))' }}>Preview</p>
          <div className="flex-1 w-full flex items-center justify-center rounded-xl p-3" style={{ background: 'rgb(var(--bg-soft))' }}>
            {mode === 'barcode'
              ? <canvas ref={canvasRef} className="max-w-full" />
              : pngUrl
                ? <img src={pngUrl} alt="QR preview" className="max-w-full" />
                : <p className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>Enter data to generate</p>
            }
          </div>
          <div className="grid grid-cols-2 gap-2 w-full">
            <button onClick={downloadPng} disabled={!pngUrl} className="btn-brand text-sm disabled:opacity-40">Download PNG</button>
            <button onClick={downloadSvg} disabled={!svgStr} className="btn-ghost text-sm disabled:opacity-40">Download SVG</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>{children}</label>;
}
function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div>
      <Label>{label}</Label>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input-base w-full" />
    </div>
  );
}
function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <Label>{label}</Label>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} className="input-base w-full h-24 resize-y" />
    </div>
  );
}
