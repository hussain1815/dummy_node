import Link from 'next/link';
import { ToolCard } from '@/components/ToolCard';
import { AdSlot } from '@/components/AdSlot';
import { TOOLS } from '@/lib/tools';
import { buildMetadata, SITE } from '@/lib/seo';

export const metadata = buildMetadata({
  title: SITE.name,
  description: SITE.description,
  path: '/',
});

const HOME_FAQ = [
  {
    q: 'Is FlowToolkit free to use?',
    a: 'Yes. Every tool is free, with no sign-up, no account, and no usage limits.',
  },
  {
    q: 'Are my files uploaded to a server?',
    a: 'No. All FlowToolkit tools run entirely in your browser. Files never leave your device.',
  },
  {
    q: 'Do I need to install anything?',
    a: 'No. Tools work in any modern browser — Chrome, Edge, Firefox, Safari — on desktop or mobile.',
  },
  {
    q: 'Which tools are available?',
    a: 'CSV splitter, JSON formatter, unit converter, BMI calculator, sitemap and robots.txt generators, image studio, PDF editor, QR/barcode generator, and more.',
  },
  {
    q: 'Does FlowToolkit track me?',
    a: 'Only basic anonymous analytics for traffic measurement. No personal data, no tool-input data, ever leaves your browser.',
  },
];

const homeFaqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: HOME_FAQ.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

const homeItemListJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: `${SITE.name} — Featured Tools`,
  itemListElement: TOOLS.filter((t) => t.status === 'live').slice(0, 10).map((t, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    url: `${SITE.url}/tools/${t.slug}/`,
    name: t.name,
  })),
};

const homeWebPageJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: SITE.name,
  url: `${SITE.url}/`,
  description: SITE.description,
  primaryImageOfPage: `${SITE.url}/images/og.png`,
  inLanguage: 'en',
  isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.url },
};

const HIGHLIGHTS = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    title: 'Runs in your browser',
    desc: 'Every tool processes files locally. Nothing is uploaded to a server, ever.',
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    title: 'Fast and lightweight',
    desc: 'Lightweight pages that load in well under a second, even on slow connections.',
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    ),
    title: 'No signup, no tracking',
    desc: 'Free, anonymous use. No accounts, no analytics in the tool surface.',
  },
];

export default function HomePage() {
  const liveCount = TOOLS.filter((t) => t.status === 'live').length;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeWebPageJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeItemListJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeFaqJsonLd) }} />
      {/* HERO */}
      <section className="container-page pt-8 sm:pt-10">
        <div className="hero-shell hero-grid">
          {/* Orbital ring */}
          <div className="ring-orbit absolute -top-40 -right-40 hidden md:block" aria-hidden />

          {/* Floating decorative tool chips (desktop) */}
          {/* <div className="float-card hidden lg:inline-flex" style={{ top: '14%',  left: '6%',   animationDelay: '0s' }} aria-hidden><span className="dot" /> CSV split</div> */}
          {/* <div className="float-card hidden lg:inline-flex" style={{ top: '70%',  left: '4%',   animationDelay: '2s' }} aria-hidden><span className="dot" /> JSON ✓</div>
          <div className="float-card hidden lg:inline-flex" style={{ top: '20%',  right: '7%',  animationDelay: '3s' }} aria-hidden><span className="dot" /> BG removed</div> */}
          {/* <div className="float-card hidden lg:inline-flex" style={{ bottom: '14%', right: '8%', animationDelay: '1s' }} aria-hidden><span className="dot" /> 0 uploads</div> */}

          <div className="relative grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-10 px-6 sm:px-10 lg:px-14 py-14 sm:py-20">
            {/* Copy */}
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full" style={{ background: 'rgba(24,182,198,0.10)', color: '#08777C', border: '1px solid rgba(24,182,198,0.20)' }}>
                <span className="live-pulse" />
                Live · {liveCount} tools online
              </span>
              <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.05]">
                Toolkit that <span className="gradient-text">never leaves</span><br />
                your browser.
              </h1>
              <p className="mt-5 text-base sm:text-lg" style={{ color: 'rgb(var(--ink-mute))' }}>
                Split CSVs, format JSON, resize images, remove backgrounds, edit PDFs — and a half-dozen more — without uploading a single byte.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/tools/" className="btn-brand px-5 py-3 text-base">
                  Explore Tools
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 5l7 7-7 7" /></svg>
                </Link>
                <Link href="/tools/csv-splitter/" className="btn-ghost px-5 py-3 text-base">Try CSV Splitter</Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>
                <span className="inline-flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-emerald-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-8 8a1 1 0 01-1.4 0l-4-4a1 1 0 011.4-1.4L8 12.6l7.3-7.3a1 1 0 011.4 0z" clipRule="evenodd"/></svg>
                  100% client-side
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-emerald-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-8 8a1 1 0 01-1.4 0l-4-4a1 1 0 011.4-1.4L8 12.6l7.3-7.3a1 1 0 011.4 0z" clipRule="evenodd"/></svg>
                  No sign-up
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-emerald-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-8 8a1 1 0 01-1.4 0l-4-4a1 1 0 011.4-1.4L8 12.6l7.3-7.3a1 1 0 011.4 0z" clipRule="evenodd"/></svg>
                  Open-source friendly
                </span>
              </div>
            </div>

            {/* Visual: terminal-card + tool deck */}
            <div className="relative">
              <div className="card p-4 sm:p-5 shadow-xl" style={{ background: 'rgb(var(--card))' }}>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#ef4444' }} />
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#f59e0b' }} />
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#10b981' }} />
                  <span className="ml-auto text-[10px] uppercase tracking-wider" style={{ color: 'rgb(var(--ink-mute))' }}>flowtoolkit</span>
                </div>
                <pre className="mt-3 text-xs sm:text-sm font-mono leading-relaxed overflow-hidden" style={{ color: 'rgb(var(--ink-soft))' }}>
{`$ open flowtoolkit.tech
> loading csv-splitter…  ✓
> parsing 1,240,000 rows  ✓
> output: 25 files (zip)  ✓
> elapsed: 1.84s
> uploads: 0`}
                </pre>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                {TOOLS.filter((t) => t.status === 'live').slice(0, 4).map((t) => (
                  <Link key={t.slug} href={`/tools/${t.slug}/`} className="card hover-lift p-3 text-xs flex items-center justify-between">
                    <span className="font-semibold">{t.name}</span>
                    <span className="chip text-[10px] py-0">{t.category}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AD: between hero and highlights */}
      <section className="container-page pt-10">
        <AdSlot />
      </section>

      {/* HIGHLIGHTS */}
      <section className="container-page pt-12 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {HIGHLIGHTS.map((h) => (
          <div key={h.title} className="card p-6">
            <div className="inline-flex w-10 h-10 items-center justify-center rounded-xl text-white" style={{ backgroundImage: 'linear-gradient(135deg, #18B6C6 0%, #08777C 100%)' }}>
              {h.icon}
            </div>
            <h3 className="mt-4 font-semibold">{h.title}</h3>
            <p className="mt-1.5 text-sm" style={{ color: 'rgb(var(--ink-mute))' }}>{h.desc}</p>
          </div>
        ))}
      </section>

      {/* AD: between sections */}
      <section className="container-page pt-12">
        <AdSlot />
      </section>

      {/* POPULAR TOOLS */}
      <section className="container-page pt-12">
        <div className="flex items-end justify-between mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Popular tools</h2>
          <Link href="/tools/" className="text-sm font-semibold text-brand">View all →</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TOOLS.filter((t) => t.status === 'live').slice(0, 6).map((t) => (
            <ToolCard key={t.slug} tool={t} />
          ))}
        </div>
      </section>

      {/* AD: between sections */}
      <section className="container-page pt-12">
        <AdSlot />
      </section>

      {/* FAQ */}
      <section className="container-page pt-12">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6">Frequently asked</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {HOME_FAQ.map((f) => (
            <details key={f.q} className="card p-5 group">
              <summary className="font-semibold cursor-pointer list-none flex items-center justify-between">
                <span>{f.q}</span>
                <svg className="w-4 h-4 transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </summary>
              <p className="mt-3 text-sm" style={{ color: 'rgb(var(--ink-mute))' }}>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-page py-16">
        <div className="card text-center px-6 py-12 sm:py-16" style={{ background: 'linear-gradient(135deg, rgba(24,182,198,0.08) 0%, rgba(8,119,124,0.10) 100%)' }}>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Built for speed and clarity</h2>
          <p className="mt-3 max-w-xl mx-auto text-sm sm:text-base" style={{ color: 'rgb(var(--ink-mute))' }}>
            Lightweight pages that load fast and ship only what each tool needs.
          </p>
          <Link href="/tools/" className="btn-brand mt-7 px-5 py-3">Browse the toolkit</Link>
        </div>
      </section>
    </>
  );
}
