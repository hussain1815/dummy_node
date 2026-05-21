import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="container-page py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-brand">404</p>
      <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">Page not found</h1>
      <p className="mt-2 max-w-md mx-auto text-sm" style={{ color: 'rgb(var(--ink-mute))' }}>
        The page you&apos;re looking for doesn&apos;t exist or has moved.
      </p>
      <Link href="/" className="btn-brand mt-8 px-5 py-3">Go home</Link>
    </section>
  );
}
