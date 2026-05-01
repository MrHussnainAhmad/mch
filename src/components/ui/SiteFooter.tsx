'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function SiteFooter() {
  const pathname = usePathname() || '';
  const hiddenRoutes = ['/admin', '/auth', '/profile', '/payment/success', '/coupncreation'];
  const shouldHide = hiddenRoutes.some((route) => pathname === route || pathname.startsWith(`${route}/`));

  if (shouldHide) {
    return null;
  }

  return (
    <footer className="relative z-10 border-t border-gray-300 bg-white">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-sm text-black">
        <p>&copy; {new Date().getFullYear()} Minecraft Host</p>
        <nav className="flex flex-wrap gap-4 text-black">
          <Link href="/terms" className="hover:text-black">Terms</Link>
          <Link href="/privacy" className="hover:text-black">Privacy</Link>
          <Link href="/refund-policy" className="hover:text-black">Refund Policy</Link>
          <Link href="/billing-pricing" className="hover:text-black">Billing & Pricing</Link>
        </nav>
      </div>
    </footer>
  );
}
