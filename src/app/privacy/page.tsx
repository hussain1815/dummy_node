import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Privacy Policy',
  description: 'FlowToolkit privacy policy — what we do and do not collect.',
  path: '/privacy/',
});

export default function PrivacyPage() {
  return (
    <section className="container-page py-16 max-w-3xl">
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Privacy Policy</h1>
      <p className="mt-2 text-sm" style={{ color: 'rgb(var(--ink-mute))' }}>Last updated: {new Date().toISOString().slice(0, 10)}</p>
      <div className="mt-6 space-y-5 text-base leading-relaxed" style={{ color: 'rgb(var(--ink-soft))' }}>
        <h2 className="text-xl font-bold" style={{ color: 'rgb(var(--ink))' }}>Files and inputs</h2>
        <p>Files you drop into FlowToolkit tools are processed locally in your browser. They are not uploaded to any server. Text inputs (such as JSON or sitemap URLs) are likewise processed on your device only.</p>

        <h2 className="text-xl font-bold" style={{ color: 'rgb(var(--ink))' }}>Cookies</h2>
        <p>FlowToolkit uses a single localStorage key (<code>flowtoolkit-theme</code>) to remember your light/dark mode preference. No tracking cookies are set.</p>

        <h2 className="text-xl font-bold" style={{ color: 'rgb(var(--ink))' }}>Analytics</h2>
        <p>The current version of FlowToolkit does not include third-party analytics. If this changes, the policy will be updated and a notice will be displayed.</p>

        <h2 className="text-xl font-bold" style={{ color: 'rgb(var(--ink))' }}>Third-party services</h2>
        <p>Inter font assets are served by Google Fonts. No personal data is sent to any other third-party service during normal usage.</p>

        <h2 className="text-xl font-bold" style={{ color: 'rgb(var(--ink))' }}>Contact</h2>
        <p>For privacy questions, reach out via the contact link in the footer.</p>
      </div>
    </section>
  );
}
