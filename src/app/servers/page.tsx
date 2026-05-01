'use client';

import { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { useRouter } from 'next/navigation';
import { BlockPanel } from '@/components/ui/BlockPanel';
import { ExpBar } from '@/components/ui/ExpBar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PixelButton } from '@/components/ui/PixelButton';
import { apiGet, apiPost } from '@/lib/api';
import type { HostedServer, Payment } from '@/lib/types';
import { useAuthStore } from '@/store/authStore';

export default function ServersPage() {
  const router = useRouter();
  const { user, loading, hydrate } = useAuthStore();
  const [servers, setServers] = useState<HostedServer[]>([]);
  const [tab, setTab] = useState<'live' | 'expired'>('live');

  async function load() {
    const data = await apiGet<{ servers: HostedServer[]; payments: Payment[] }>('/servers/mine');
    setServers(data.servers);
  }

  useEffect(() => {
    hydrate().catch(() => {});
  }, [hydrate]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/auth');
      return;
    }
    if (user.role === 'admin') {
      router.replace('/admin');
      return;
    }

    load().catch(console.error);

    const socket = io(process.env.NEXT_PUBLIC_API_ORIGIN || 'http://localhost:4000', { withCredentials: true });
    socket.on('status:updated', () => load().catch(console.error));
    return () => {
      socket.disconnect();
    };
  }, [loading, user, router]);

  const liveServers = useMemo(() => servers.filter((s) => s.status !== 'Expired'), [servers]);
  const expiredServers = useMemo(() => servers.filter((s) => s.status === 'Expired'), [servers]);
  const visibleServers = tab === 'live' ? liveServers : expiredServers;

  async function openCheckout(orderId: string) {
    const renew = await apiPost<{ success: boolean; orderId: string }>(`/orders/${orderId}/renew`, {});
    const checkout = await apiPost<{ checkoutUrl: string }>('/create-checkout', { orderId: renew.orderId });
    window.location.assign(checkout.checkoutUrl);
  }

  return (
    <div className="space-y-6">
      <BlockPanel className="bg-white">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="pixel-title text-xs">All Purchased Servers</h1>
          <div className="flex gap-2">
            <PixelButton className={tab === 'live' ? '' : 'bg-white text-black'} onClick={() => setTab('live')}>
              Live ({liveServers.length})
            </PixelButton>
            <PixelButton className={tab === 'expired' ? '' : 'bg-white text-black'} onClick={() => setTab('expired')}>
              Expired ({expiredServers.length})
            </PixelButton>
          </div>
        </div>

        <div className="space-y-4">
          {visibleServers.map((server) => {
            const days = server.expiryDate ? Math.ceil((new Date(server.expiryDate).getTime() - Date.now()) / 86400000) : null;
            return (
              <article key={server._id} className="rounded-lg border border-gray-300 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words text-xl text-black sm:text-2xl">{server.serverName}</p>
                    <p className="text-sm text-black sm:text-base">
                      {server.edition} {server.version}{server.hardcore ? ' | Hardcore' : ''} | {server.region} | {server.provider}
                    </p>
                  </div>
                  <StatusBadge status={server.status} />
                </div>

                <div className="mt-3">
                  <ExpBar value={server.progress} />
                </div>

                <div className="mt-3 grid gap-2 text-sm text-black sm:text-base md:grid-cols-3">
                  <p>IP: {server.serverIP ? `${server.serverIP}:${server.port}` : 'Pending'}</p>
                  <p>Panel: {server.panelURL || 'Pending'}</p>
                  <p>
                    Expiry:{' '}
                    {server.expiryDate
                      ? `${new Date(server.expiryDate).toLocaleDateString()} (${days} days)`
                      : 'Unavailable'}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap gap-3">
                  {server.orderId ? (
                    <PixelButton onClick={() => openCheckout(server.orderId as string).catch(console.error)}>
                      Renew Server
                    </PixelButton>
                  ) : null}
                  {server.serverIP ? (
                    <PixelButton
                      className="bg-white text-black"
                      onClick={() => navigator.clipboard.writeText(`${server.serverIP}:${server.port}`)}
                    >
                      Copy IP
                    </PixelButton>
                  ) : null}
                </div>
              </article>
            );
          })}

          {visibleServers.length === 0 ? (
            <p className="text-lg text-black">
              {tab === 'live' ? 'No live servers found.' : 'No expired servers found.'}
            </p>
          ) : null}
        </div>
      </BlockPanel>
    </div>
  );
}


