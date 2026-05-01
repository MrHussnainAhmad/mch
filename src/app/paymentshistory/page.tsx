'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { formatDistanceToNowStrict } from 'date-fns';
import { useRouter } from 'next/navigation';
import { io } from 'socket.io-client';
import { BlockPanel } from '@/components/ui/BlockPanel';
import { apiGet } from '@/lib/api';
import type { Payment } from '@/lib/types';
import { useAuthStore } from '@/store/authStore';

type PaymentView = Payment & {
  beforeTotal: number;
  afterTotal: number;
  planName: string;
};

export default function PaymentsHistoryPage() {
  const router = useRouter();
  const { user, loading, hydrate } = useAuthStore();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [openPaymentId, setOpenPaymentId] = useState<string | null>(null);

  async function load() {
    const data = await apiGet<{ payments: Payment[]; servers: unknown[] }>('/servers/mine');
    setPayments(data.payments);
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
    socket.on('payment:updated', () => load().catch(console.error));
    return () => {
      socket.disconnect();
    };
  }, [loading, user, router]);

  const rows = useMemo<PaymentView[]>(() => {
    const completed = payments
      .filter((payment) => payment.status === 'completed')
      .sort((a, b) => new Date(a.paidAt).getTime() - new Date(b.paidAt).getTime());

    const withTotals = completed.reduce<{ running: number; rows: PaymentView[] }>(
      (acc, payment) => {
        const beforeTotal = acc.running;
        const afterTotal = beforeTotal + payment.amount;
        acc.rows.push({
          ...payment,
          beforeTotal,
          afterTotal,
          planName: payment.orderId?.planId?.name || 'Unknown Plan',
        });
        return { running: afterTotal, rows: acc.rows };
      },
      { running: 0, rows: [] }
    ).rows;

    return withTotals.reverse();
  }, [payments]);

  return (
    <div className="space-y-6">
      <BlockPanel className="bg-white">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="pixel-title text-xs">Payment History</h1>
          <Link href="/dashboard" className="text-sm text-black hover:text-black">
            Back to Dashboard
          </Link>
        </div>
        <p className="mb-4 text-sm text-black">Thanks for every purchase. Click any payment to view full details.</p>

        <div className="space-y-2">
          {rows.map((payment) => {
            const paymentId = String((payment as { lemonOrderId?: string; paddleTransactionId?: string }).lemonOrderId || (payment as { paddleTransactionId?: string }).paddleTransactionId || payment._id).slice(0, 16);
            const isOpen = openPaymentId === payment._id;
            return (
              <div key={payment._id} className="rounded-md border border-gray-300 bg-white text-black">
                <button
                  type="button"
                  className="flex w-full flex-wrap items-center justify-between gap-2 p-3 text-left text-sm sm:text-base"
                  onClick={() => setOpenPaymentId((current) => (current === payment._id ? null : payment._id))}
                >
                  <span className="break-all">#{paymentId}</span>
                  <span className="break-words">{payment.planName}</span>
                  <span className="whitespace-nowrap">${payment.amount.toFixed(2)} {payment.currency}</span>
                </button>

                {isOpen ? (
                  <div className="border-t border-gray-300 bg-white p-3 text-sm text-black">
                    <p><strong>Payment ID:</strong> #{paymentId}</p>
                    <p><strong>Plan:</strong> {payment.planName}</p>
                    <p><strong>Price Paid:</strong> ${payment.amount.toFixed(2)} {payment.currency}</p>
                    <p><strong>Paid:</strong> {new Date(payment.paidAt).toLocaleString()} ({formatDistanceToNowStrict(new Date(payment.paidAt), { addSuffix: true })})</p>
                    <p><strong>Total Spent Before:</strong> ${payment.beforeTotal.toFixed(2)} USD</p>
                    <p><strong>Total Spent After:</strong> ${payment.afterTotal.toFixed(2)} USD</p>
                    <p className="mt-2 text-black">Thanks for your purchase. We appreciate your support.</p>
                  </div>
                ) : null}
              </div>
            );
          })}

          {rows.length === 0 ? <p className="text-black">No completed payments yet.</p> : null}
        </div>
      </BlockPanel>
    </div>
  );
}


