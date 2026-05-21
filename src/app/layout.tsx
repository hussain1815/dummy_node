import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { AdSlot } from '@/components/AdSlot';
import { buildMetadata, SITE } from '@/lib/seo';
import { GoogleAnalytics } from '@next/third-parties/google';

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });

export const metadata: Metadata = buildMetadata({
  title: SITE.name,
  description: SITE.description,
  keywords: ['online tools', 'free developer tools', 'csv splitter', 'json formatter', 'unit converter', 'bmi calculator', 'sitemap generator'],
});

const themeScript = `
(function(){
  try {
    var t = localStorage.getItem('flowtoolkit-theme');
    if (!t) t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    if (t === 'dark') document.documentElement.classList.add('dark');
    document.documentElement.style.colorScheme = t;
  } catch(e){}
})();
`;

const orgJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE.name,
  alternateName: 'FlowToolkit — Free Online Tools',
  url: SITE.url,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE.url}/logo/logo-light.png`,
    width: 512,
    height: 512,
  },
  image: `${SITE.url}/images/og.png`,
  description: SITE.description,
  foundingDate: '2026-05',
  slogan: 'Toolkit that never leaves your browser',
  knowsAbout: [
    'CSV processing',
    'JSON formatting',
    'Image resizing',
    'Sitemap generation',
    'Robots.txt configuration',
    'Unit conversion',
    'PDF editing',
    'QR code generation',
    'SQL formatting',
    'UUID generation',
  ],
  areaServed: 'Worldwide',
};

const siteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE.name,
  url: SITE.url,
  potentialAction: {
    '@type': 'SearchAction',
    target: `${SITE.url}/tools/?q={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <head>
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#FFFFFF" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)"  content="#0B0F14" />
        <link rel="icon" href="/favicons/favicon.ico" sizes="any" />
        <link rel="icon" type="image/svg+xml" href="/favicons/favicon.svg" />
        <link rel="icon" type="image/png" sizes="96x96" href="/favicons/favicon-96x96.png" />
        <link rel="apple-touch-icon" href="/favicons/apple-touch-icon.png" />
        <link rel="manifest" href="/favicons/site.webmanifest" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }} />
      </head>
      <body className="font-sans">
        <ThemeProvider>
          <Navbar />
          <main id="main">
            <div className="2xl:grid 2xl:grid-cols-[160px_minmax(0,1fr)_160px] 2xl:gap-8 2xl:max-w-screen-2xl 2xl:mx-auto 2xl:px-6">
              <aside className="hidden 2xl:block">
                <div className="sticky top-24">
                  <AdSlot variant="sidebar" label="Ad" />
                </div>
              </aside>
              <div className="min-w-0">{children}</div>
              <aside className="hidden 2xl:block">
                <div className="sticky top-24">
                  <AdSlot variant="sidebar" label="Ad" />
                </div>
              </aside>
            </div>
          </main>
          <Footer />
        </ThemeProvider>
        <GoogleAnalytics gaId="G-WPCVFV5CW9" />
      </body>
    </html>
  );
}
