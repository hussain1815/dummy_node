export type ToolCategory = 'Data' | 'SEO' | 'Dev' | 'Utility';

export interface ToolMeta {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: ToolCategory;
  keywords: string[];
  faq: { q: string; a: string }[];
  status: 'live' | 'beta' | 'soon';
}

export const TOOLS: ToolMeta[] = [
  {
    slug: 'csv-splitter',
    name: 'CSV Splitter',
    tagline: 'Split large CSV files into chunks by row count or size.',
    description: 'Free, fully in-browser CSV splitter. Drop a CSV, TSV, or TXT file, choose row count or megabytes per chunk, and download a ZIP of split files. Headers are preserved in every chunk. Files never leave your device.',
    category: 'Data',
    keywords: ['csv splitter', 'split csv online', 'large csv chunk', 'csv to zip', 'tsv splitter'],
    faq: [
      { q: 'Are my files uploaded?', a: 'No. All parsing and splitting runs locally in your browser using Web Workers.' },
      { q: 'Is there a size limit?', a: 'No hard limit. Speed depends on your device memory and CPU.' },
      { q: 'Does every chunk keep the header?', a: "Yes by default. Toggle 'Include header in every file' to change." },
    ],
    status: 'live',
  },
  {
    slug: 'json-formatter',
    name: 'JSON Formatter',
    tagline: 'Beautify, minify, and validate JSON instantly.',
    description: 'Paste raw JSON and format it with proper indentation, or minify it to one line. Errors are reported with line and column. Runs entirely in your browser.',
    category: 'Dev',
    keywords: ['json formatter', 'json beautifier', 'json validator', 'json minify', 'pretty json'],
    faq: [
      { q: 'Does it send my JSON to a server?', a: 'No. Parsing happens via JSON.parse locally in your browser.' },
      { q: 'What indentation is used?', a: 'Two spaces by default. You can switch to four spaces or tab.' },
    ],
    status: 'live',
  },
  {
    slug: 'unit-converter',
    name: 'Unit Converter',
    tagline: 'Convert length, mass, temperature, volume, and more.',
    description: 'A fast unit converter for everyday and engineering use. Supports length, mass, temperature, time, volume, and data units. Conversions are computed instantly as you type.',
    category: 'Utility',
    keywords: ['unit converter', 'metric to imperial', 'length converter', 'temperature converter'],
    faq: [
      { q: 'Which categories are supported?', a: 'Length, mass, temperature, time, volume, and data.' },
      { q: 'Is precision configurable?', a: 'Results round to 6 significant figures by default.' },
    ],
    status: 'live',
  },
  {
    slug: 'bmi-calculator',
    name: 'BMI Calculator',
    tagline: 'Calculate Body Mass Index with metric or imperial units.',
    description: 'Enter your height and weight to instantly see your BMI and the WHO category. Supports metric (cm / kg) and imperial (ft, in / lb). Nothing is sent to a server.',
    category: 'Utility',
    keywords: ['bmi calculator', 'body mass index', 'health calculator'],
    faq: [
      { q: 'Is BMI accurate for athletes?', a: 'BMI does not distinguish muscle from fat. Use it as a general indicator, not a diagnosis.' },
    ],
    status: 'live',
  },
  {
    slug: 'sitemap-generator',
    name: 'Sitemap Generator',
    tagline: 'Build a valid sitemap.xml from a URL list.',
    description: 'Paste URLs (one per line), set change frequency and priority, and download a valid sitemap.xml. Useful for static sites and SEO submissions to Google Search Console.',
    category: 'SEO',
    keywords: ['sitemap generator', 'sitemap.xml', 'seo sitemap', 'xml sitemap'],
    faq: [
      { q: 'What format is produced?', a: 'Sitemap protocol 0.9 — the same format Google and Bing accept.' },
    ],
    status: 'live',
  },
  {
    slug: 'robots-generator',
    name: 'Robots.txt Generator',
    tagline: 'Compose a robots.txt with rules and AI crawler controls.',
    description: 'Generate a robots.txt with per-user-agent allow/disallow rules and modern AI crawler support (GPTBot, ClaudeBot, PerplexityBot, Google-Extended). Download instantly.',
    category: 'SEO',
    keywords: ['robots.txt generator', 'crawler rules', 'seo robots', 'block ai crawlers'],
    faq: [
      { q: 'Where do I place robots.txt?', a: 'At the root of your domain, e.g. https://example.com/robots.txt.' },
    ],
    status: 'live',
  },
  {
    slug: 'image-resize',
    name: 'Image Studio',
    tagline: 'Resize, crop, compress, convert format, and remove background — all in your browser.',
    description: 'A full image toolbox: resize with aspect lock, crop with a draggable selector, compress for the web, convert between PNG / JPEG / WebP, and remove the background using a local ML model. Files never leave your device.',
    category: 'Utility',
    keywords: ['image resize', 'image crop', 'image compress', 'remove background', 'png to jpg', 'jpg to webp', 'image converter'],
    faq: [
      { q: 'Which formats are supported?', a: 'PNG, JPEG, and WebP — any format your browser can decode.' },
      { q: 'How does background removal work?', a: 'A small ML model (@imgly/background-removal, ~10 MB) is downloaded once and cached. It runs entirely in your browser.' },
      { q: 'Will compression reduce quality?', a: 'JPEG and WebP are lossy — adjust the quality slider. PNG is lossless.' },
    ],
    status: 'live',
  },
  {
    slug: 'code-converter',
    name: 'Code Converter',
    tagline: 'Rule-based JavaScript ↔ Python syntax translation.',
    description: 'A best-effort translator between JavaScript and Python for common patterns (variables, functions, control flow, console output). Always review output — language semantics differ.',
    category: 'Dev',
    keywords: ['javascript to python', 'python to javascript', 'code converter', 'transpile js python', 'ts to py', 'java to python', 'go to python'],
    faq: [
      { q: 'Is the conversion exact?', a: 'No. It is rule-based and works through a JavaScript-shaped intermediate form. Library calls and semantics need manual review.' },
      { q: 'Which languages are supported?', a: 'JavaScript, TypeScript, Python, Java, Go, Ruby, and PHP. Conversion quality is highest between syntactically close languages.' },
    ],
    status: 'live',
  },
  {
    slug: 'pdf-editor',
    name: 'PDF Editor',
    tagline: 'Merge, split, reorder, rotate, and preview PDF pages — all in your browser.',
    description: 'Open one or more PDFs, merge their pages into a single document, drag-and-drop to reorder, rotate pages in 90° steps, delete unwanted pages, extract any single page as its own PDF, or split every page into separate files. Click any thumbnail for a full-size preview. All processing is local.',
    category: 'Utility',
    keywords: ['pdf editor', 'pdf merge', 'pdf split', 'rotate pdf', 'reorder pdf pages', 'extract pdf page', 'edit pdf browser'],
    faq: [
      { q: 'Does it upload my PDFs?', a: 'No. PDFs are parsed and edited locally using pdf.js and pdf-lib.' },
      { q: 'Can I merge multiple PDFs?', a: 'Yes — drop additional PDFs onto the dropzone and their pages append to the queue.' },
      { q: 'Can I reorder pages by drag-and-drop?', a: 'Yes. Drag any thumbnail onto another to reposition it.' },
      { q: 'Can I split each page into its own file?', a: "Yes. Click 'Split each → ZIP' to download a zip containing every page as a separate PDF." },
    ],
    status: 'live',
  },
  {
    slug: 'qr-barcode',
    name: 'QR & Barcode Generator',
    tagline: 'Generate URL, WiFi, WhatsApp, email QR codes and CODE128/EAN/UPC barcodes.',
    description: 'Generate styled QR codes for URLs, WiFi credentials, WhatsApp messages, emails, and plain text. Generate barcodes in CODE128, CODE39, EAN-13/8, UPC, ITF-14, MSI, codabar, and pharmacode. Export as PNG or SVG with custom colors, size, margin, and error correction.',
    category: 'Utility',
    keywords: ['qr code generator', 'wifi qr code', 'whatsapp qr', 'barcode generator', 'code128', 'ean13', 'upc'],
    faq: [
      { q: 'Which QR types are supported?', a: 'URL, plain text, WiFi (WPA/WEP/open), WhatsApp wa.me links, and mailto. WiFi QRs use the standard Android/iOS WIFI:T:...; payload.' },
      { q: 'Which barcode formats are supported?', a: 'CODE128, CODE39, EAN-13, EAN-8, UPC, ITF-14, MSI, pharmacode, and codabar via JsBarcode.' },
      { q: 'Can I export SVG?', a: 'Yes — both QR codes and barcodes export as PNG and SVG.' },
    ],
    status: 'live',
  },
  {
    slug: 'sql-formatter',
    name: 'SQL Formatter',
    tagline: 'Format and prettify SQL for MySQL, Postgres, SQLite, BigQuery, and 7 more dialects.',
    description: 'Paste any SQL and prettify it with consistent indentation and keyword casing. Supports 11 dialects including MySQL, PostgreSQL, SQLite, MariaDB, BigQuery, Redshift, Snowflake, Spark SQL, T-SQL, and PL/SQL. Minify back to one line in a click.',
    category: 'Dev',
    keywords: ['sql formatter', 'sql beautifier', 'sql pretty print', 'mysql formatter', 'postgres formatter'],
    faq: [
      { q: 'Which SQL dialects are supported?', a: 'Standard SQL, MySQL, PostgreSQL, SQLite, MariaDB, BigQuery, Redshift, Snowflake, Spark SQL, T-SQL (MSSQL), and PL/SQL (Oracle).' },
      { q: 'Can I minify SQL too?', a: "Yes — the Minify button collapses whitespace for compact one-line output." },
    ],
    status: 'live',
  },
  {
    slug: 'uuid-generator',
    name: 'UUID Generator',
    tagline: 'Generate UUID v4, time-sortable UUID v7, and Nano IDs in bulk.',
    description: 'Generate cryptographically random UUID v4, time-sortable UUID v7 (RFC 9562 draft), and Nano IDs in bulk (up to 1000 at once). Toggle hyphens, uppercase, and Nano ID length. Copy individually or all, or download as a .txt file.',
    category: 'Dev',
    keywords: ['uuid generator', 'guid generator', 'uuid v4', 'uuid v7', 'nano id'],
    faq: [
      { q: 'What is UUID v7?', a: 'A time-sortable UUID variant where the first 48 bits encode the Unix millisecond timestamp — useful as a database primary key without sacrificing global uniqueness.' },
      { q: 'Is the randomness secure?', a: 'Yes. All IDs use the browser crypto.getRandomValues / crypto.randomUUID — same source used for cryptographic keys.' },
    ],
    status: 'live',
  },
  {
    slug: 'base64',
    name: 'Base64 Encoder / Decoder',
    tagline: 'Encode and decode Base64 text and files, with optional URL-safe variant.',
    description: 'Encode plain text to Base64 or decode Base64 back to text, with UTF-8 safety. Encode binary files to base64 data URLs for inlining. Toggle URL-safe encoding (base64url with `-` and `_`, no padding) for tokens and JWTs.',
    category: 'Dev',
    keywords: ['base64 encoder', 'base64 decoder', 'base64url', 'base64 image', 'data url'],
    faq: [
      { q: 'What does URL-safe mean?', a: '`+` becomes `-`, `/` becomes `_`, padding `=` is stripped. Required for tokens that travel in URLs.' },
      { q: 'Can I encode an image to base64?', a: 'Yes — click "Encode file…" to get a `data:` URL ready to inline.' },
    ],
    status: 'live',
  },
  {
    slug: 'word-counter',
    name: 'Word Counter',
    tagline: 'Live word, character, sentence, reading-time, and readability stats.',
    description: 'Live word, character (with and without spaces), sentence, paragraph, and line counts. Reading-time and speaking-time estimates with configurable WPM, plus average word length, average words per sentence, longest word, and a Flesch reading-ease score.',
    category: 'Utility',
    keywords: ['word counter', 'character counter', 'reading time', 'flesch reading ease', 'text stats'],
    faq: [
      { q: 'How is reading time calculated?', a: 'Words divided by your chosen WPM (default 200, typical adult silent reading). Speaking time uses 130 WPM.' },
      { q: 'What is Flesch reading ease?', a: 'A 0–100 score where higher = easier. 60–70 is the standard target for general audiences.' },
    ],
    status: 'live',
  },
  {
    slug: 'case-converter',
    name: 'Case Converter',
    tagline: 'Convert between 14 case styles — camel, snake, kebab, Pascal, and more.',
    description: 'Switch any text between 14 case styles: UPPER, lower, Sentence, Title, camelCase, PascalCase, snake_case, CONSTANT_CASE, kebab-case, Train-Case, dot.case, path/case, aLtErNaTiNg, and iNVERSE. Conversion is instant as you type.',
    category: 'Dev',
    keywords: ['case converter', 'camel case', 'snake case', 'kebab case', 'pascal case', 'title case'],
    faq: [
      { q: 'Does it preserve acronyms?', a: 'Acronyms in PascalCase / camelCase input split into separate words. Edit manually if you need a different segmentation.' },
    ],
    status: 'live',
  },
];

export const CATEGORIES: ToolCategory[] = ['Data', 'SEO', 'Dev', 'Utility'];

export function getTool(slug: string): ToolMeta | undefined {
  return TOOLS.find((t) => t.slug === slug);
}
