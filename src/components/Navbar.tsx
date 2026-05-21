'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ThemeToggle } from './ThemeToggle';

const NAV = [
  { href: '/',         label: 'Home' },
  { href: '/tools/',   label: 'Tools' },
  { href: '/about/',   label: 'About' },
];

export const BMC_URL = 'https://whop.com/checkout/plan_2aPzH5dEBvUsq';

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 backdrop-blur-md" style={{ background: 'rgb(var(--bg) / 0.78)', borderBottom: '1px solid rgb(var(--line))' }}>
      <div className="container-page flex items-center justify-between h-16">
        <Link href="/" className="flex items-center gap-2" aria-label="FlowToolkit home">
          <img src="/logo/logo-light.png" alt="FlowToolkit" width={160} height={40} className="h-9 sm:h-10 w-auto block dark:hidden" />
          <img src="/logo/logo-dark.png"  alt="FlowToolkit" width={160} height={40} className="h-9 sm:h-10 w-auto hidden dark:block" />
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="px-3 py-2 text-sm font-medium rounded-lg hover:text-brand"
              style={{ color: 'rgb(var(--ink-soft))' }}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={BMC_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex btn-brand text-xs sm:text-sm px-3 sm:px-4 py-2"
            aria-label="Buy me a coffee"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 11h14a2 2 0 010 4h-1M3 11v6a2 2 0 002 2h9a2 2 0 002-2v-2M3 11V7a2 2 0 012-2h9a2 2 0 012 2v4M7 3v2M11 3v2" />
            </svg>
            <span className="hidden sm:inline">Buy me a coffee</span>
            <span className="sm:hidden">Coffee</span>
          </a>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg"
            style={{ border: '1px solid rgb(var(--line))' }}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              {open
                ? <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t" style={{ borderColor: 'rgb(var(--line))' }}>
          <div className="container-page py-3 flex flex-col gap-1">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="px-3 py-2 text-sm font-medium rounded-lg"
                style={{ color: 'rgb(var(--ink-soft))' }}
              >
                {n.label}
              </Link>
            ))}
            <a
              href={BMC_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 text-sm font-medium rounded-lg text-brand"
            >
              ☕ Buy me a coffee
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
