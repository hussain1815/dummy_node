'use client';

import { useMemo, useState } from 'react';
import { toast } from '@/components/Toast';

const FREQS = ['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'] as const;

type Mode = 'manual' | 'crawl';

type PageContent = { kind: 'html' | 'markdown'; body: string };

type Fetcher = (url: string) => Promise<PageContent | null>;

const FETCHERS: Fetcher[] = [
  // Direct cross-origin fetch (works only if target sends ACAO).
  async (url) => {
    try {
      const r = await fetch(url, { mode: 'cors' });
      if (r.ok) {
        const body = await r.text();
        if (body) return { kind: 'html', body };
      }
    } catch {}
    return null;
  },
  // r.jina.ai — no custom headers (avoids CORS preflight). Returns markdown.
  async (url) => {
    try {
      const r = await fetch(`https://r.jina.ai/${url}`);
      if (r.ok) {
        const body = await r.text();
        if (body) return { kind: 'markdown', body };
      }
    } catch {}
    return null;
  },
  // allorigins JSON.
  async (url) => {
    try {
      const r = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`);
      if (!r.ok) return null;
      const j = (await r.json()) as { contents?: string };
      if (j.contents) return { kind: 'html', body: j.contents };
    } catch {}
    return null;
  },
  // codetabs proxy.
  async (url) => {
    try {
      const r = await fetch(`https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`);
      if (r.ok) {
        const body = await r.text();
        if (body) return { kind: 'html', body };
      }
    } catch {}
    return null;
  },
  // allorigins raw fallback.
  async (url) => {
    try {
      const r = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`);
      if (r.ok) {
        const body = await r.text();
        if (body) return { kind: 'html', body };
      }
    } catch {}
    return null;
  },
];

async function fetchPage(url: string): Promise<PageContent | null> {
  for (const f of FETCHERS) {
    const res = await f(url);
    if (res) return res;
  }
  return null;
}

function extractLinks(content: PageContent, base: string): string[] {
  if (content.kind === 'html') {
    const doc = new DOMParser().parseFromString(content.body, 'text/html');
    return Array.from(doc.querySelectorAll('a[href]'))
      .map((a) => a.getAttribute('href') ?? '')
      .filter(Boolean);
  }
  // markdown: [text](url) and <url> and bare URLs.
  const urls = new Set<string>();
  const re = /\[[^\]]*\]\((https?:\/\/[^\s)]+)\)|<(https?:\/\/[^\s>]+)>|(?:^|\s)(https?:\/\/[^\s)<>"']+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content.body)) !== null) {
    const u = m[1] || m[2] || m[3];
    if (u) urls.add(u);
  }
  void base;
  return Array.from(urls);
}

function sameOrigin(a: string, b: string): boolean {
  try { return new URL(a).host === new URL(b).host; } catch { return false; }
}

function normalize(href: string, base: string): string | null {
  try {
    const u = new URL(href, base);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    u.hash = '';
    // Strip common asset extensions
    if (/\.(?:png|jpe?g|gif|svg|webp|ico|css|js|pdf|zip|mp4|mp3|woff2?)(?:\?.*)?$/i.test(u.pathname)) return null;
    return u.toString();
  } catch { return null; }
}

async function crawl(start: string, maxPages: number, maxDepth: number, onProgress: (found: number, queued: number) => void): Promise<string[]> {
  const visited = new Set<string>();
  const found = new Set<string>([start]);
  type QueueItem = { url: string; depth: number };
  const queue: QueueItem[] = [{ url: start, depth: 0 }];

  while (queue.length && found.size < maxPages) {
    const { url, depth } = queue.shift()!;
    if (visited.has(url)) continue;
    visited.add(url);

    const content = await fetchPage(url);
    if (!content) continue;

    if (depth < maxDepth) {
      const links = extractLinks(content, url);
      for (const href of links) {
        const abs = normalize(href, url);
        if (!abs) continue;
        if (!sameOrigin(abs, start)) continue;
        if (found.has(abs)) continue;
        if (found.size >= maxPages) break;
        found.add(abs);
        queue.push({ url: abs, depth: depth + 1 });
      }
    }
    onProgress(found.size, queue.length);
  }
  return Array.from(found);
}

export function SitemapGenerator() {
  const [mode, setMode] = useState<Mode>('manual');
  const [urls, setUrls] = useState('https://example.com/\nhttps://example.com/about\nhttps://example.com/contact');
  const [freq, setFreq] = useState<typeof FREQS[number]>('weekly');
  const [priority, setPriority] = useState('0.8');
  const [includeLastmod, setIncludeLastmod] = useState(true);

  // Crawl state
  const [site, setSite] = useState('https://example.com');
  const [maxPages, setMaxPages] = useState(50);
  const [maxDepth, setMaxDepth] = useState(2);
  const [crawling, setCrawling] = useState(false);
  const [crawlMsg, setCrawlMsg] = useState('');

  async function runCrawl() {
    let start = site.trim();
    if (!start) return;
    if (!/^https?:\/\//i.test(start)) start = 'https://' + start;
    setCrawling(true);
    setCrawlMsg('Crawling…');
    try {
      const found = await crawl(start, maxPages, maxDepth, (f, q) => {
        setCrawlMsg(`Found ${f} URLs · queue ${q}`);
      });
      setUrls(found.join('\n'));
      toast.success(`Crawled ${found.length} URLs`);
    } catch (e) {
      toast.error((e as Error).message || 'Crawl failed');
    } finally {
      setCrawling(false);
      setCrawlMsg('');
    }
  }

  const xml = useMemo(() => {
    const list = urls.split(/\r?\n/).map((u) => u.trim()).filter(Boolean);
    const today = new Date().toISOString().slice(0, 10);
    const items = list.map((u) => {
      const safe = u.replace(/&/g, '&amp;');
      return `  <url>\n    <loc>${safe}</loc>${includeLastmod ? `\n    <lastmod>${today}</lastmod>` : ''}\n    <changefreq>${freq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
    }).join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`;
  }, [urls, freq, priority, includeLastmod]);

  function copy() { navigator.clipboard.writeText(xml).then(() => toast.success('Copied')); }
  function download() {
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'sitemap.xml'; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="card p-3 flex gap-2">
        {(['manual', 'crawl'] as Mode[]).map((m) => (
          <button key={m} onClick={() => setMode(m)}
            className={mode === m ? 'btn-brand text-sm flex-1' : 'btn-ghost text-sm flex-1'}>
            {m === 'manual' ? 'Manual URL list' : 'Crawl live website'}
          </button>
        ))}
      </div>

      {mode === 'crawl' && (
        <div className="card p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr_auto] gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>Website URL</label>
              <input value={site} onChange={(e) => setSite(e.target.value)} className="input-base w-full" placeholder="https://example.com" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>Max pages</label>
              <input type="number" min={1} max={500} value={maxPages} onChange={(e) => setMaxPages(Math.max(1, Math.min(500, parseInt(e.target.value) || 50)))} className="input-base w-full" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>Max depth</label>
              <input type="number" min={1} max={5} value={maxDepth} onChange={(e) => setMaxDepth(Math.max(1, Math.min(5, parseInt(e.target.value) || 2)))} className="input-base w-full" />
            </div>
            <button onClick={runCrawl} disabled={crawling} className="btn-brand disabled:opacity-60">
              {crawling ? 'Crawling…' : 'Start crawl'}
            </button>
          </div>
          {crawlMsg && (
            <p className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>{crawlMsg}</p>
          )}
          <p className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>
            <span className="font-semibold" style={{ color: '#b45309' }}>Note:</span> the crawl runs in your browser. Sites without CORS headers are fetched via public proxies (r.jina.ai, allorigins.win). Heavy JS-rendered SPAs may not yield links because no JS is executed.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-4">
          <p className="text-sm font-semibold mb-3">URLs ({urls.split(/\r?\n/).filter((u) => u.trim()).length})</p>
          <textarea value={urls} onChange={(e) => setUrls(e.target.value)} className="input-base w-full h-72 font-mono text-xs resize-y" spellCheck={false} />
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold">sitemap.xml</p>
            <div className="flex items-center gap-2">
              <button onClick={copy} className="text-xs text-brand">Copy</button>
              <button onClick={download} className="text-xs text-brand">Download</button>
            </div>
          </div>
          <textarea value={xml} readOnly className="input-base w-full h-72 font-mono text-xs resize-y" spellCheck={false} />
        </div>
      </div>

      <div className="card p-4 flex flex-wrap items-center gap-4">
        <div className="inline-flex items-center gap-2">
          <span className="text-sm" style={{ color: 'rgb(var(--ink-mute))' }}>Change freq</span>
          <select value={freq} onChange={(e) => setFreq(e.target.value as typeof FREQS[number])} className="input-base">
            {FREQS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
        <div className="inline-flex items-center gap-2">
          <span className="text-sm" style={{ color: 'rgb(var(--ink-mute))' }}>Priority</span>
          <input type="number" min={0} max={1} step={0.1} value={priority} onChange={(e) => setPriority(e.target.value)} className="input-base w-20" />
        </div>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={includeLastmod} onChange={(e) => setIncludeLastmod(e.target.checked)} />
          <span className="text-sm">Include lastmod (today)</span>
        </label>
      </div>
    </div>
  );
}
