'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { formatDistanceToNowStrict } from 'date-fns';
import { io } from 'socket.io-client';
import { BlockPanel } from '@/components/ui/BlockPanel';
import { ExpBar } from '@/components/ui/ExpBar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PixelButton } from '@/components/ui/PixelButton';
import { Modal } from '@/components/ui/Modal';
import { apiGet, apiPost } from '@/lib/api';
import { getPlanHoverText } from '@/lib/planHoverText';
import { cpuLabel, ramLabel, storageLabel } from '@/lib/planSpec';
import type { CouponPoster, HostedServer, Payment, Plan } from '@/lib/types';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading, hydrate } = useAuthStore();
  const [servers, setServers] = useState<HostedServer[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [serversLeft, setServersLeft] = useState(0);
  const [showSoldOut, setShowSoldOut] = useState(false);
  const [latecomerEmail, setLatecomerEmail] = useState('');
  const [showNotifySaved, setShowNotifySaved] = useState(false);
  const [couponPoster, setCouponPoster] = useState<CouponPoster | null>(null);
  const [showCouponPoster, setShowCouponPoster] = useState(false);

  async function load() {
    const [data, plansData, availability] = await Promise.all([
      apiGet<{ servers: HostedServer[]; payments: Payment[]; couponPoster?: CouponPoster | null }>('/servers/mine'),
      apiGet<{ plans: Plan[] }>('/plans'),
      apiGet<{ serversLeft: number }>('/plans/availability'),
    ]);
    setServers(data.servers);
    setPayments(data.payments);
    setPlans([...plansData.plans].sort((a, b) => Number(a.price) - Number(b.price)));
    setServersLeft(availability.serversLeft);
    setCouponPoster(data.couponPoster || null);
    setShowCouponPoster(Boolean(data.couponPoster?.imageData));
  }

  async function saveLatecomer() {
    if (!latecomerEmail.trim()) return;
    await apiPost('/plans/latecomers', { email: latecomerEmail.trim() });
    setShowNotifySaved(true);
    setLatecomerEmail('');
    setShowSoldOut(false);
  }

  useEffect(() => {
    hydrate().catch(() => {});
  }, [hydrate]);

  useEffect(() => {
    if (loading) return;
    if (!user) return void router.replace('/auth');
    if (user.role === 'admin') return void router.replace('/admin');

    load().catch(console.error);
    const socket = io(process.env.NEXT_PUBLIC_API_ORIGIN || 'http://localhost:4000', { withCredentials: true });
    socket.on('status:updated', () => load().catch(console.error));
    socket.on('payment:updated', () => load().catch(console.error));
    return () => {
      socket.disconnect();
    };
  }, [loading, user, router]);

  const metrics = useMemo(() => {
    const active = servers.filter((s) => !['Expired', 'Cancelled'].includes(s.status)).length;
    const totalSpent = payments.filter((p) => p.status === 'completed').reduce((sum, payment) => sum + payment.amount, 0);
    const renewals = servers.filter((s) => s.expiryDate && new Date(s.expiryDate) > new Date()).length;
    return { active, totalSpent, renewals };
  }, [servers, payments]);

  const latestServer = useMemo(() => {
    const liveServers = servers.filter((server) => !['Expired', 'Cancelled'].includes(server.status));
    if (!liveServers.length) return null;
    return [...liveServers].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
  }, [servers]);

  const recentPayments = useMemo(() => payments.slice(0, 3), [payments]);

  async function openCheckout(orderId: string) {
    const renew = await apiPost<{ success: boolean; orderId: string }>(`/orders/${orderId}/renew`, {});
    const checkout = await apiPost<{ checkoutUrl: string }>('/create-checkout', { orderId: renew.orderId });
    window.location.assign(checkout.checkoutUrl);
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-3">
        <BlockPanel><p className="pixel-title">Active Servers</p><p className="mt-2 text-3xl font-bold text-black md:text-4xl">{metrics.active}</p></BlockPanel>
        <BlockPanel><p className="pixel-title">Total Spent</p><p className="mt-2 text-3xl font-bold text-black md:text-4xl">${metrics.totalSpent.toFixed(2)}</p></BlockPanel>
        <BlockPanel>
          <p className="pixel-title">Upcoming Renewals</p>
          <p className="mt-2 text-3xl font-bold text-black md:text-4xl">{metrics.renewals}</p>
          <p className="mt-2 text-sm text-black">Servers left: {serversLeft}</p>
        </BlockPanel>
      </section>

      <BlockPanel>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="pixel-title">Latest Server</h2>
          {servers.length > 1 ? <Link href="/servers" className="text-sm text-black hover:text-black">Show all servers</Link> : null}
        </div>

        {latestServer ? (
          <article className="rounded-lg border border-gray-300 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-2xl font-bold text-black">{latestServer.serverName}</p>
                <p className="text-sm text-black">{latestServer.edition} {latestServer.version} | {latestServer.region} | {latestServer.provider}</p>
              </div>
              <StatusBadge status={latestServer.status} />
            </div>
            <div className="mt-3"><ExpBar value={latestServer.progress} /></div>
            <div className="mt-3 grid gap-2 text-sm text-black md:grid-cols-3">
              <p>IP: {latestServer.serverIP ? `${latestServer.serverIP}:${latestServer.port}` : 'Pending'}</p>
              <p>Panel: {latestServer.panelURL || 'Pending'}</p>
              <p>Expiry: {latestServer.expiryDate ? new Date(latestServer.expiryDate).toLocaleDateString() : 'Unavailable'}</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {latestServer.orderId ? <PixelButton onClick={() => openCheckout(latestServer.orderId as string).catch(console.error)}>Renew Server</PixelButton> : null}
              {latestServer.serverIP ? <PixelButton className="border-gray-300 bg-white text-black hover:border-black" onClick={() => navigator.clipboard.writeText(`${latestServer.serverIP}:${latestServer.port}`)}>Copy IP</PixelButton> : null}
            </div>
          </article>
        ) : servers.length > 0 ? (
          <p className="text-black">Looks Like Your Server Is Expired!</p>
        ) : (
          <p className="text-black">No servers yet. Place your first order from Configure.</p>
        )}
      </BlockPanel>

      <BlockPanel>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="pixel-title">Plans</h2>
          <Link href="/configure" className="text-sm text-black hover:text-black">Open configurator</Link>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <article key={plan._id} title={getPlanHoverText(plan.name)} className="rounded-lg border border-gray-300 bg-white p-3">
              <p className="font-semibold text-black">{plan.name}</p>
              <p className="mt-1 text-sm text-black">{plan.provider}</p>
              <ul className="mt-1 list-disc pl-5 text-sm text-black">
                <li>{cpuLabel(plan)}</li>
                <li>{ramLabel(plan)}</li>
                <li>{storageLabel(plan)}</li>
              </ul>
              <p className="mt-2 text-lg font-bold text-black">{plan.currency || 'PKR'} {plan.price}/month</p>
              <div className="mt-3">
                {serversLeft > 0 ? (
                  <Link href={`/configure?planId=${encodeURIComponent(plan._id)}`}>
                    <PixelButton className="w-full">Configure & Purchase</PixelButton>
                  </Link>
                ) : (
                  <PixelButton className="w-full border-gray-300 bg-white text-black hover:border-black" onClick={() => setShowSoldOut(true)}>
                    Out of Servers
                  </PixelButton>
                )}
              </div>
            </article>
          ))}
        </div>
      </BlockPanel>

      <BlockPanel>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="pixel-title">Payment History</h2>
          {payments.length > 3 ? <Link href="/paymentshistory" className="text-sm text-black hover:text-black">Show all payments</Link> : null}
        </div>
        <div className="space-y-2 text-sm">
          {recentPayments.map((payment) => (
            <div key={payment._id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-300 bg-white p-2 text-black">
              <span className="break-all">#{String((payment as { lemonOrderId?: string; paddleTransactionId?: string }).lemonOrderId || (payment as { paddleTransactionId?: string }).paddleTransactionId || 'pending').slice(0, 16)}</span>
              <span className="whitespace-nowrap">${payment.amount.toFixed(2)} {payment.currency}</span>
              <span className="whitespace-nowrap">{formatDistanceToNowStrict(new Date(payment.paidAt), { addSuffix: true })}</span>
            </div>
          ))}
          {payments.length === 0 ? <p className="text-black">No payments recorded.</p> : null}
        </div>
      </BlockPanel>

      <Modal
        open={showSoldOut}
        title="We are sorry, we are out of servers."
        message="You see we are best, that is why we are out of slots. Drop your email and we can contact you."
        actions={
          <>
            <PixelButton onClick={() => saveLatecomer().catch(console.error)}>Notify Me</PixelButton>
            <PixelButton className="border-gray-300 bg-white text-black hover:border-black" onClick={() => setShowSoldOut(false)}>
              Close
            </PixelButton>
          </>
        }
      >
        <input
          className="minecraft-input mt-3"
          placeholder="you@example.com"
          value={latecomerEmail}
          onChange={(e) => setLatecomerEmail(e.target.value)}
        />
      </Modal>

      <Modal
        open={showNotifySaved}
        title="Thank you."
        message="We will contact you when slots open."
        actions={<PixelButton onClick={() => setShowNotifySaved(false)}>OK</PixelButton>}
      />

      {showCouponPoster && couponPoster?.imageData ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-3">
          <div className="relative h-[250px] w-[500px] max-h-[90vh] max-w-[90vw] overflow-hidden rounded-xl shadow-2xl">
            <button
              type="button"
              className="absolute right-2 top-2 z-10 rounded-md border border-gray-300 bg-white/95 px-2 py-1 text-xs text-black hover:bg-white"
              onClick={() => setShowCouponPoster(false)}
            >
              Close
            </button>
            <Image src={couponPoster.imageData} alt="Coupon offer poster" width={2560} height={1440} className="block h-full w-full object-cover" />
          </div>
        </div>
      ) : null}
    </div>
  );
}

