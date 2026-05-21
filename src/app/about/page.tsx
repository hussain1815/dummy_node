import { buildMetadata, SITE } from '@/lib/seo';
import { TOOLS } from '@/lib/tools';

export const metadata = buildMetadata({
  title: 'About',
  description: 'FlowToolkit is a privacy-first collection of free, browser-based developer and productivity tools. Founded May 2026. Every tool runs locally, never uploads files, requires no account.',
  path: '/about/',
  keywords: ['about flowtoolkit', 'privacy tools', 'client-side tools', 'browser based utilities', 'free online tools'],
});

const FACTS = [
  { label: 'Founded', value: 'May 2026' },
  { label: 'Pricing', value: 'Free, no paid tier' },
  { label: 'Account required', value: 'No' },
  { label: 'Server-side processing', value: 'None' },
  { label: 'Tools available', value: `${TOOLS.filter((t) => t.status === 'live').length}+ live` },
  { label: 'Languages', value: 'English' },
];

export default function AboutPage() {
  const liveCount = TOOLS.filter((t) => t.status === 'live').length;

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About FlowToolkit',
    url: `${SITE.url}/about/`,
    description: 'About FlowToolkit — a free, privacy-first suite of browser-based developer and productivity tools, founded May 2026.',
    inLanguage: 'en',
    mainEntity: {
      '@type': 'Organization',
      name: SITE.name,
      url: SITE.url,
      foundingDate: '2026-05',
      description: SITE.description,
      logo: `${SITE.url}/logo/logo-light.png`,
      slogan: 'Toolkit that never leaves your browser',
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE.url}/` },
      { '@type': 'ListItem', position: 2, name: 'About', item: `${SITE.url}/about/` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <section className="container-page py-16 max-w-3xl">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">About FlowToolkit</h1>
        <p className="mt-3 text-sm" style={{ color: 'rgb(var(--ink-mute))' }}>
          Founded May 2026. {liveCount}+ free, client-side tools.
        </p>

        <div className="mt-6 space-y-5 text-base leading-relaxed" style={{ color: 'rgb(var(--ink-soft))' }}>
          <p>
            <strong>FlowToolkit</strong> is a privacy-first collection of free, browser-based tools for developers, marketers, content creators, and everyday users. Every utility ships as a statically rendered page and runs entirely on your device — no signup, no upload, no tracking of your file content or form inputs.
          </p>

          <h2 className="text-xl font-bold mt-8" style={{ color: 'rgb(var(--ink))' }}>Quick facts</h2>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <tbody>
                {FACTS.map((f, i) => (
                  <tr key={f.label} className={i % 2 === 0 ? 'bg-transparent' : ''} style={i % 2 === 1 ? { background: 'rgba(0,0,0,0.02)' } : {}}>
                    <td className="px-4 py-2.5 font-semibold w-1/2" style={{ color: 'rgb(var(--ink))' }}>{f.label}</td>
                    <td className="px-4 py-2.5" style={{ color: 'rgb(var(--ink-soft))' }}>{f.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="text-xl font-bold mt-8" style={{ color: 'rgb(var(--ink))' }}>Mission</h2>
          <p>
            Replace common SaaS micro-tools — CSV splitters, JSON formatters, image resizers, sitemap generators — with static, client-side equivalents. Files stay on your machine. The web platform is powerful enough to handle these tasks locally; FlowToolkit removes the unnecessary server round-trip.
          </p>

          <h2 className="text-xl font-bold mt-8" style={{ color: 'rgb(var(--ink))' }}>How it works</h2>
          <ol className="list-decimal pl-6 space-y-2">
            <li>You open a tool page.</li>
            <li>You provide input via file drop, paste, or form fields.</li>
            <li>The tool runs the operation locally in your browser.</li>
            <li>You copy, download, or share the output. Nothing is uploaded.</li>
          </ol>

          <h2 className="text-xl font-bold mt-8" style={{ color: 'rgb(var(--ink))' }}>Privacy</h2>
          <p>
            FlowToolkit operates no application server that processes user data. Tool inputs — files, text, form fields — never leave the browser tab. The only persistent storage used is one <code>localStorage</code> key (<code>flowtoolkit-theme</code>) for the light/dark mode preference. Anonymous pageview counts are collected via Google Analytics; no input data is captured.
          </p>

          <h2 className="text-xl font-bold mt-8" style={{ color: 'rgb(var(--ink))' }}>Why browser-only?</h2>
          <p>
            Many of these tasks — splitting a CSV, formatting JSON, resizing an image — don&apos;t need a backend. Running them locally is faster (no upload round-trip), more private (data never leaves your device), and removes any dependency on third-party infrastructure or uptime.
          </p>

          <h2 className="text-xl font-bold mt-8" style={{ color: 'rgb(var(--ink))' }}>Feedback</h2>
          <p>
            Have a tool you wish existed, or found a bug? Use the contact link in the site footer.
          </p>
        </div>
      </section>
    </>
  );
}
