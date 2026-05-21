import type { Metadata } from "next";

export const SITE = {
  name: "FlowToolkit",
  url: "https://flowtoolkit.tech",
  description:
    "A premium collection of free, browser-based developer and productivity tools — CSV splitter, JSON formatter, unit converters, BMI, sitemap & robots generators, image resize, and more.",
  twitter: "@flowtoolkit",
};

export function buildMetadata(opts: {
  title: string;
  description?: string;
  path?: string;
  keywords?: string[];
}): Metadata {
  const fullTitle =
    opts.title === SITE.name
      ? `${SITE.name} — Free Online Tools, Built for Speed`
      : `${opts.title} | ${SITE.name}`;
  const description = opts.description ?? SITE.description;
  const url = `${SITE.url}${opts.path ?? "/"}`;
  return {
    title: fullTitle,
    description,
    keywords: opts.keywords,
    metadataBase: new URL(SITE.url),
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title: fullTitle,
      description,
      url,
      siteName: SITE.name,
      images: [{ url: "/images/og.png", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: ["/images/og.png"],
    },
    robots: { index: true, follow: true },
  };
}
