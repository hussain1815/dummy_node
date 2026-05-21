import { ToolsDashboard } from './ToolsDashboard';
import { AdSlot } from '@/components/AdSlot';
import { buildMetadata, SITE } from '@/lib/seo';
import { TOOLS } from '@/lib/tools';

export const metadata = buildMetadata({
  title: 'All Tools',
  description: 'Browse the full collection of FlowToolkit utilities. CSV splitter, JSON formatter, unit converter, BMI calculator, sitemap and robots.txt generators, image studio, code converter, PDF editor — all browser-based.',
  path: '/tools/',
  keywords: ['online tools', 'developer tools', 'productivity tools', 'browser tools'],
});

const breadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE.url}/` },
    { '@type': 'ListItem', position: 2, name: 'Tools', item: `${SITE.url}/tools/` },
  ],
};

const itemListJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'FlowToolkit Tools',
  itemListElement: TOOLS.filter((t) => t.status === 'live').map((t, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    url: `${SITE.url}/tools/${t.slug}/`,
    name: t.name,
  })),
};

export default function ToolsPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      <section className="container-page pt-10">
        <header className="mb-6 max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">All tools</h1>
          <p className="mt-2 text-base" style={{ color: 'rgb(var(--ink-mute))' }}>
            Search and filter the FlowToolkit catalogue. Every tool runs in your browser.
          </p>
        </header>
      </section>

      <section className="container-page pb-8">
        <ToolsDashboard />
      </section>

      <section className="container-page pb-12">
        <AdSlot />
      </section>
    </>
  );
}
