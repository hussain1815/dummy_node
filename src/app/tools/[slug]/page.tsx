import { notFound } from 'next/navigation';
import { ToolPageShell } from '@/components/ToolPageShell';
import { ToolRunner } from '@/components/tools/ToolRunner';
import { TOOLS, getTool } from '@/lib/tools';
import { buildMetadata, SITE } from '@/lib/seo';

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) return {};
  return buildMetadata({
    title: tool.name,
    description: tool.description,
    path: `/tools/${tool.slug}/`,
    keywords: tool.keywords,
  });
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) notFound();

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: tool.faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  const appJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: `${tool.name} — ${SITE.name}`,
    description: tool.description,
    url: `${SITE.url}/tools/${tool.slug}/`,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any (web browser)',
    browserRequirements: 'Requires JavaScript',
    inLanguage: 'en',
    isAccessibleForFree: true,
    image: `${SITE.url}/images/og.png`,
    keywords: tool.keywords.join(', '),
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    publisher: {
      '@type': 'Organization',
      name: SITE.name,
      url: SITE.url,
      logo: `${SITE.url}/logo/logo-light.png`,
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE.url}/` },
      { '@type': 'ListItem', position: 2, name: 'Tools', item: `${SITE.url}/tools/` },
      { '@type': 'ListItem', position: 3, name: tool.name, item: `${SITE.url}/tools/${tool.slug}/` },
    ],
  };

  const howToJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `How to use ${tool.name}`,
    description: tool.description,
    totalTime: 'PT1M',
    supply: [{ '@type': 'HowToSupply', name: 'Your input file or data' }],
    tool: [{ '@type': 'HowToTool', name: 'A modern web browser' }],
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: `Open ${tool.name}`,
        text: `Visit ${SITE.url}/tools/${tool.slug}/ in your browser.`,
        url: `${SITE.url}/tools/${tool.slug}/`,
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Provide your input',
        text: 'Drop a file, paste your content, or fill in the required fields directly on the page. Everything stays in your browser.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Adjust options',
        text: 'Tweak any available settings — output format, units, chunk size, indentation, etc. — to match what you need.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Get the result',
        text: 'Copy the output, download the file, or save the generated content. Nothing was uploaded.',
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }} />
      <ToolPageShell tool={tool}>
        <ToolRunner slug={tool.slug} />
      </ToolPageShell>
    </>
  );
}
