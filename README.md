# FlowToolkit

Free, browser-based developer and productivity tools. Static Next.js app.

## Stack

Next.js 15 (App Router) · TypeScript · Tailwind CSS · Framer Motion · Static export (`next.config.mjs` → `output: 'export'`).

## Develop

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # static export to ./out
npm run lint
```

## Project layout

```
src/
├── app/
│   ├── layout.tsx              # Root layout (theme, fonts, JSON-LD)
│   ├── page.tsx                # Home
│   ├── tools/
│   │   ├── page.tsx            # Tools dashboard
│   │   ├── ToolsDashboard.tsx  # Client-side search + filter
│   │   └── [slug]/page.tsx     # Dynamic tool route (statically generated)
│   ├── about/                  # About page
│   ├── privacy/                # Privacy policy
│   └── not-found.tsx
├── components/
│   ├── Navbar.tsx / Footer.tsx
│   ├── ThemeToggle.tsx
│   ├── FlowBackground.tsx      # Animated SVG flow lines
│   ├── ToolCard.tsx
│   ├── ToolPageShell.tsx       # Shared tool-page layout (breadcrumb, FAQ)
│   ├── Toast.tsx               # Lightweight in-house toast
│   └── tools/
│       ├── ToolRunner.tsx      # slug → dynamic-imported component
│       ├── CsvSplitter.tsx
│       ├── JsonFormatter.tsx
│       ├── UnitConverter.tsx
│       ├── BmiCalculator.tsx
│       ├── SitemapGenerator.tsx
│       ├── RobotsGenerator.tsx
│       ├── ImageResize.tsx
│       ├── CodeConverter.tsx
│       └── PdfEditor.tsx
├── lib/
│   ├── tools.ts                # Registry: metadata, FAQ, status
│   ├── csv.ts                  # Papa Parse split logic
│   ├── units.ts                # Unit conversion engine
│   ├── codeConvert.ts          # JS↔Python rule-based translation
│   └── seo.ts                  # Metadata helper
├── providers/
│   └── ThemeProvider.tsx       # Class-based dark mode + localStorage
└── app/globals.css             # Brand variables, utilities
```

## Adding a tool

1. Append entry in `src/lib/tools.ts` (slug, name, category, FAQ).
2. Create component under `src/components/tools/`.
3. Register in `ToolRunner.tsx` (dynamic import).

The dynamic route `/tools/[slug]/` and dashboard pick it up automatically. Build will fail at `generateStaticParams` if the slug is missing from the registry.

## Brand

Primary `#18B6C6` · Secondary `#08777C` · Dark bg `#0B0F14` · Light bg `#FFFFFF`. Theme persisted in `localStorage.flowtoolkit-theme`.

## External app

`EXTERNAL_APP_URL` in `src/components/Navbar.tsx` points the "Open App" link out to the existing application — change there to update site-wide.

## Deploy

`npm run build` outputs static HTML in `./out`. Drop on Vercel, Netlify, Cloudflare Pages, or any static host. Trailing slashes are on (`trailingSlash: true`) for clean URLs.
