import Link from 'next/link';

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-20 border-t" style={{ borderColor: 'rgb(var(--line))', background: 'rgb(var(--bg-soft))' }}>
      <div className="container-page py-10 grid grid-cols-1 sm:grid-cols-3 gap-8">
        <div>
          <img src="/logo/logo-light.png" alt="FlowToolkit" width={160} height={40} className="h-9 w-auto block dark:hidden" />
          <img src="/logo/logo-dark.png"  alt="FlowToolkit" width={160} height={40} className="h-9 w-auto hidden dark:block" />
          <p className="mt-3 text-sm" style={{ color: 'rgb(var(--ink-mute))' }}>
            Fast, free, browser-based tools for developers, marketers, and everyday users.
          </p>
        </div>
        <nav aria-label="Footer">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgb(var(--ink-mute))' }}>Product</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/tools/" className="hover:text-brand">All tools</Link></li>
            <li><Link href="/about/" className="hover:text-brand">About</Link></li>
            <li><Link href="/privacy/" className="hover:text-brand">Privacy</Link></li>
          </ul>
        </nav>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgb(var(--ink-mute))' }}>Privacy</p>
          <p className="mt-3 text-sm" style={{ color: 'rgb(var(--ink-soft))' }}>
            Every tool runs locally in your browser. Your files and inputs never leave your device.
          </p>
        </div>
      </div>
      <div className="container-page pb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <p className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>© {year} FlowToolkit. All rights reserved.</p>
        <p className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>
          Powered by{' '}
          <a
            href="https://confiatech.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold hover:text-brand"
            style={{ color: 'rgb(var(--ink-soft))' }}
          >
            ConfiaTech
          </a>
        </p>
      </div>
    </footer>
  );
}
