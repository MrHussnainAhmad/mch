import type { Metadata } from 'next';
import './globals.css';
import { Toolbar } from '@/components/ui/Toolbar';
import { SiteFooter } from '@/components/ui/SiteFooter';
import { ToastViewport } from '@/components/ui/ToastViewport';

export const metadata: Metadata = {
  title: 'Minecraft Host | Minecraft Server Hosting',
  description: 'Premium manual Minecraft server hosting with real-time status and admin-managed deployment.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <div className="page-bg" />
        <Toolbar />
        <ToastViewport />
        <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-3 pb-14 pt-6 sm:px-4 sm:pt-8">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}

