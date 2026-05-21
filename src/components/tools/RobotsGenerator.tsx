'use client';

import { useMemo, useState } from 'react';
import { toast } from '@/components/Toast';

type Rule = 'allow' | 'disallow';

interface BotDef { id: string; group: 'Search' | 'AI' | 'Social' | 'Other'; }

const BOTS: BotDef[] = [
  // Search
  { id: 'Googlebot',          group: 'Search' },
  { id: 'Googlebot-Image',    group: 'Search' },
  { id: 'Bingbot',            group: 'Search' },
  { id: 'DuckDuckBot',        group: 'Search' },
  { id: 'YandexBot',          group: 'Search' },
  { id: 'Baiduspider',        group: 'Search' },
  // AI
  { id: 'GPTBot',             group: 'AI' },
  { id: 'ChatGPT-User',       group: 'AI' },
  { id: 'ClaudeBot',          group: 'AI' },
  { id: 'Claude-Web',         group: 'AI' },
  { id: 'anthropic-ai',       group: 'AI' },
  { id: 'PerplexityBot',      group: 'AI' },
  { id: 'Google-Extended',    group: 'AI' },
  { id: 'CCBot',              group: 'AI' },
  { id: 'Bytespider',         group: 'AI' },
  { id: 'Amazonbot',          group: 'AI' },
  { id: 'Applebot-Extended',  group: 'AI' },
  // Social
  { id: 'Twitterbot',         group: 'Social' },
  { id: 'facebookexternalhit',group: 'Social' },
  { id: 'LinkedInBot',        group: 'Social' },
  { id: 'Slackbot',           group: 'Social' },
];

const GROUPS: BotDef['group'][] = ['Search', 'AI', 'Social', 'Other'];

export function RobotsGenerator() {
  const [sitemap, setSitemap]       = useState('https://example.com/sitemap.xml');
  const [disallow, setDisallow]     = useState('/admin\n/private');
  const [allow, setAllow]           = useState('/');
  const [defaultRule, setDefaultRule] = useState<Rule>('allow');
  const [crawlDelay, setCrawlDelay] = useState('');
  const [perBot, setPerBot]         = useState<Record<string, Rule>>(() =>
    Object.fromEntries(BOTS.map((b) => [b.id, 'allow' as Rule])),
  );

  function bulk(group: BotDef['group'], rule: Rule) {
    setPerBot((p) => {
      const next = { ...p };
      BOTS.filter((b) => b.group === group).forEach((b) => { next[b.id] = rule; });
      return next;
    });
  }

  function bulkAll(rule: Rule) {
    setPerBot(Object.fromEntries(BOTS.map((b) => [b.id, rule])));
  }

  const text = useMemo(() => {
    const lines: string[] = [];
    // Default for all crawlers
    lines.push('# Default rules for all crawlers');
    lines.push('User-agent: *');
    if (defaultRule === 'allow') {
      allow.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).forEach((p) => lines.push(`Allow: ${p}`));
      disallow.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).forEach((p) => lines.push(`Disallow: ${p}`));
    } else {
      lines.push('Disallow: /');
      allow.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).forEach((p) => lines.push(`Allow: ${p}`));
    }
    if (crawlDelay) lines.push(`Crawl-delay: ${crawlDelay}`);
    lines.push('');

    // Per-bot
    GROUPS.forEach((g) => {
      const botsInGroup = BOTS.filter((b) => b.group === g);
      if (!botsInGroup.length) return;
      lines.push(`# ${g} bots`);
      botsInGroup.forEach((b) => {
        const rule = perBot[b.id];
        // Skip if matches default → less noise
        if (rule === defaultRule) return;
        lines.push(`User-agent: ${b.id}`);
        lines.push(rule === 'allow' ? 'Allow: /' : 'Disallow: /');
        lines.push('');
      });
    });

    if (sitemap.trim()) lines.push(`Sitemap: ${sitemap.trim()}`);
    return lines.join('\n');
  }, [sitemap, disallow, allow, defaultRule, crawlDelay, perBot]);

  function copy() { navigator.clipboard.writeText(text).then(() => toast.success('Copied')); }
  function download() {
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'robots.txt'; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Defaults */}
      <div className="card p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2 flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'rgb(var(--ink-mute))' }}>Default rule for unlisted crawlers</span>
          <div className="flex gap-2 ml-auto">
            {(['allow', 'disallow'] as Rule[]).map((r) => (
              <button key={r} onClick={() => setDefaultRule(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${defaultRule === r ? 'btn-brand py-1.5 px-3.5' : 'btn-ghost py-1.5 px-3.5'}`}>
                {r === 'allow' ? 'Allow' : 'Disallow'}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>Allow paths (one per line)</label>
          <textarea value={allow} onChange={(e) => setAllow(e.target.value)} className="input-base w-full h-24 font-mono text-xs resize-y" spellCheck={false} />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>Disallow paths (one per line)</label>
          <textarea value={disallow} onChange={(e) => setDisallow(e.target.value)} className="input-base w-full h-24 font-mono text-xs resize-y" spellCheck={false} />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>Sitemap URL</label>
          <input value={sitemap} onChange={(e) => setSitemap(e.target.value)} className="input-base w-full" placeholder="https://example.com/sitemap.xml" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>Crawl-delay (optional, seconds)</label>
          <input value={crawlDelay} onChange={(e) => setCrawlDelay(e.target.value)} className="input-base w-full" placeholder="" />
        </div>
      </div>

      {/* Per-bot */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <p className="text-sm font-semibold">Per-bot rules</p>
          <div className="flex gap-2 text-xs">
            <button onClick={() => bulkAll('allow')} className="btn-ghost py-1 px-2.5 text-xs">Allow all</button>
            <button onClick={() => bulkAll('disallow')} className="btn-ghost py-1 px-2.5 text-xs">Disallow all</button>
          </div>
        </div>

        {GROUPS.filter((g) => BOTS.some((b) => b.group === g)).map((g) => (
          <div key={g} className="mb-4 last:mb-0">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'rgb(var(--ink-mute))' }}>{g}</p>
              <div className="flex gap-1.5 text-[10px]">
                <button onClick={() => bulk(g, 'allow')}    className="px-2 py-0.5 rounded text-[10px] font-semibold" style={{ background: 'rgba(16,185,129,0.12)', color: '#059669' }}>Allow group</button>
                <button onClick={() => bulk(g, 'disallow')} className="px-2 py-0.5 rounded text-[10px] font-semibold" style={{ background: 'rgba(239,68,68,0.12)', color: '#dc2626' }}>Block group</button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {BOTS.filter((b) => b.group === g).map((b) => {
                const rule = perBot[b.id];
                return (
                  <div key={b.id} className="flex items-center justify-between rounded-lg p-2.5" style={{ background: 'rgb(var(--bg-soft))', border: '1px solid rgb(var(--line))' }}>
                    <code className="text-xs font-mono">{b.id}</code>
                    <div className="flex gap-1">
                      <button onClick={() => setPerBot((p) => ({ ...p, [b.id]: 'allow' }))}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold transition ${rule === 'allow' ? '' : 'opacity-50 hover:opacity-100'}`}
                        style={{ background: rule === 'allow' ? '#10b981' : 'transparent', color: rule === 'allow' ? '#fff' : 'rgb(var(--ink-mute))', border: rule === 'allow' ? 'none' : '1px solid rgb(var(--line))' }}>
                        Allow
                      </button>
                      <button onClick={() => setPerBot((p) => ({ ...p, [b.id]: 'disallow' }))}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold transition ${rule === 'disallow' ? '' : 'opacity-50 hover:opacity-100'}`}
                        style={{ background: rule === 'disallow' ? '#ef4444' : 'transparent', color: rule === 'disallow' ? '#fff' : 'rgb(var(--ink-mute))', border: rule === 'disallow' ? 'none' : '1px solid rgb(var(--line))' }}>
                        Block
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Output */}
      <div className="card p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold">robots.txt</p>
          <div className="flex items-center gap-2">
            <button onClick={copy} className="text-xs text-brand">Copy</button>
            <button onClick={download} className="text-xs text-brand">Download</button>
          </div>
        </div>
        <textarea value={text} readOnly className="input-base w-full h-72 font-mono text-xs resize-y" spellCheck={false} />
      </div>
    </div>
  );
}
