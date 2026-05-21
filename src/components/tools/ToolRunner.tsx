'use client';

import dynamic from 'next/dynamic';

const Loading = () => (
  <div className="card p-10 text-center text-sm" style={{ color: 'rgb(var(--ink-mute))' }}>Loading tool…</div>
);

const CsvSplitter      = dynamic(() => import('./CsvSplitter').then((m) => m.CsvSplitter),           { loading: Loading, ssr: false });
const JsonFormatter    = dynamic(() => import('./JsonFormatter').then((m) => m.JsonFormatter),       { loading: Loading, ssr: false });
const UnitConverter    = dynamic(() => import('./UnitConverter').then((m) => m.UnitConverter),       { loading: Loading, ssr: false });
const BmiCalculator    = dynamic(() => import('./BmiCalculator').then((m) => m.BmiCalculator),       { loading: Loading, ssr: false });
const SitemapGenerator = dynamic(() => import('./SitemapGenerator').then((m) => m.SitemapGenerator), { loading: Loading, ssr: false });
const RobotsGenerator  = dynamic(() => import('./RobotsGenerator').then((m) => m.RobotsGenerator),   { loading: Loading, ssr: false });
const ImageResize      = dynamic(() => import('./ImageResize').then((m) => m.ImageResize),           { loading: Loading, ssr: false });
const CodeConverter    = dynamic(() => import('./CodeConverter').then((m) => m.CodeConverter),       { loading: Loading, ssr: false });
const PdfEditor        = dynamic(() => import('./PdfEditor').then((m) => m.PdfEditor),               { loading: Loading, ssr: false });
const QrBarcode        = dynamic(() => import('./QrBarcode').then((m) => m.QrBarcode),               { loading: Loading, ssr: false });
const SqlFormatter     = dynamic(() => import('./SqlFormatter').then((m) => m.SqlFormatter),         { loading: Loading, ssr: false });
const UuidGenerator    = dynamic(() => import('./UuidGenerator').then((m) => m.UuidGenerator),       { loading: Loading, ssr: false });
const Base64           = dynamic(() => import('./Base64').then((m) => m.Base64),                     { loading: Loading, ssr: false });
const WordCounter      = dynamic(() => import('./WordCounter').then((m) => m.WordCounter),           { loading: Loading, ssr: false });
const CaseConverter    = dynamic(() => import('./CaseConverter').then((m) => m.CaseConverter),       { loading: Loading, ssr: false });

const MAP: Record<string, React.ComponentType> = {
  'csv-splitter':      CsvSplitter,
  'json-formatter':    JsonFormatter,
  'unit-converter':    UnitConverter,
  'bmi-calculator':    BmiCalculator,
  'sitemap-generator': SitemapGenerator,
  'robots-generator':  RobotsGenerator,
  'image-resize':      ImageResize,
  'code-converter':    CodeConverter,
  'pdf-editor':        PdfEditor,
  'qr-barcode':        QrBarcode,
  'sql-formatter':     SqlFormatter,
  'uuid-generator':    UuidGenerator,
  'base64':            Base64,
  'word-counter':      WordCounter,
  'case-converter':    CaseConverter,
};

export function ToolRunner({ slug }: { slug: string }) {
  const C = MAP[slug];
  if (!C) return <div className="card p-10 text-center">Tool not found.</div>;
  return <C />;
}
