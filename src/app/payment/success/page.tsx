'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { BlockPanel } from '@/components/ui/BlockPanel';
import { PixelButton } from '@/components/ui/PixelButton';

function PaymentSuccessContent() {
  const search = useSearchParams();
  const [status, setStatus] = useState('Waiting for verified Lemon webhook confirmation...');

  useEffect(() => {
    const orderId = search?.get('orderId');
    setStatus(
      orderId
        ? 'Payment recorded. Your server will only activate after a verified Lemon webhook is received.'
        : 'Payment recorded. Your server will only activate after a verified Lemon webhook is received.'
    );
  }, [search]);

  return (
    <BlockPanel className="mx-auto max-w-2xl text-center bg-white">
      <h1 className="pixel-title text-sm text-black">Order Confirmed</h1>
      <p className="mt-4 text-2xl">{status}</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/dashboard">
          <PixelButton>Open Dashboard</PixelButton>
        </Link>
        <Link href="/configure">
          <PixelButton className="bg-white text-black shadow-[0_4px_0_#1d1d1d]">Order Another</PixelButton>
        </Link>
      </div>
    </BlockPanel>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<BlockPanel className="mx-auto max-w-2xl text-center">Loading payment status...</BlockPanel>}>
      <PaymentSuccessContent />
    </Suspense>
  );
}


