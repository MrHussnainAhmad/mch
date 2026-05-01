'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect } from 'react';
import { LogOut, UserCircle2 } from 'lucide-react';
import { PixelButton } from '@/components/ui/PixelButton';
import { useAuthStore } from '@/store/authStore';

export function Toolbar() {
  const { user, loading, hydrate, logout } = useAuthStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const logoHref = user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/';

  return (
    <header className="sticky top-0 z-40 border-b border-gray-300 bg-white/95 backdrop-blur-md">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-4">
        <Link href={logoHref} className="flex items-center gap-2 text-sm font-extrabold tracking-[0.03em] text-black sm:text-base">
          <Image src="/assets/logo.png" alt="Minecraft Host logo" width={30} height={30} className="rounded-md" />
          <span className="hidden sm:inline">Minecraft Host</span>
          <span className="sm:hidden">MHost</span>
        </Link>

        <div className="flex flex-wrap items-center justify-end gap-2 text-sm">
          {loading ? null : user?.role === 'admin' ? (
            <Link href="/plans" className="nav-chip">
              Plans
            </Link>
          ) : null}
          {loading ? null : user ? (
            <>
              {user.role === 'admin' ? (
                <>
                  <Link href="/coupncreation" className="nav-chip">
                    Create Coupon
                  </Link>
                  <Link href="/admin/latecommers" className="nav-chip">
                    LC
                  </Link>
                </>
              ) : (
                <Link href="/profile" className="nav-chip">
                  <UserCircle2 size={14} />
                  Profile
                </Link>
              )}
            </>
          ) : null}

          {loading ? null : user ? (
            <button
              className="nav-chip"
              onClick={async () => {
                await logout();
                window.location.href = '/';
              }}
            >
              <LogOut size={14} />
              Logout
            </button>
          ) : (
            <Link href="/auth">
              <PixelButton>Login / Sign Up</PixelButton>
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}

