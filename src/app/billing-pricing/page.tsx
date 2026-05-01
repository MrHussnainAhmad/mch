import type { Metadata } from 'next';
import Link from 'next/link';
import { apiGet } from '@/lib/api';
import type { Plan } from '@/lib/types';
import { getPlanHoverText } from '@/lib/planHoverText';
import { cpuLabel, ramLabel, storageLabel } from '@/lib/planSpec';

export const metadata: Metadata = {
  title: 'Billing & Pricing | Minecraft Host',
  description: 'View Minecraft Host plan pricing, billing workflow, taxes, and renewal behavior.',
};

async function getPlans(): Promise<Plan[]> {
  try {
    const data = await apiGet<{ plans: Plan[] }>('/plans');
    return [...(data.plans || [])].sort((a, b) => Number(a.price) - Number(b.price));
  } catch {
    return [];
  }
}

export default async function BillingPricingPage() {
  const plans = await getPlans();

  return (
    <div className="mx-auto max-w-5xl space-y-6 rounded-xl border border-gray-300 bg-white p-6 text-black">
      <header>
        <h1 className="text-3xl font-bold text-black">Billing & Pricing</h1>
        <p className="mt-2 text-sm text-black">Last updated: May 1, 2026</p>
      </header>

      <section className="space-y-3 text-sm leading-7">
        <p>
          This page explains pricing, payment flow, provisioning sequence, renewals, and policy expectations for Minecraft Host services.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-black">Current Plan Pricing</h2>
        <div className="space-y-2">
          {plans.map((plan) => (
            <article key={plan._id} title={getPlanHoverText(plan.name)} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-300 bg-white p-3">
              <div>
                <p className="font-semibold text-black">{plan.name}</p>
                <ul className="mt-1 list-disc pl-5 text-sm text-black">
                  <li>{cpuLabel(plan)}</li>
                  <li>{ramLabel(plan)}</li>
                  <li>{storageLabel(plan)}</li>
                  <li>{plan.provider}</li>
                </ul>
              </div>
              <p className="text-lg font-bold text-black">{plan.currency || 'USD'} {Number(plan.price).toFixed(2)}/month</p>
            </article>
          ))}
          {plans.length === 0 ? <p className="text-sm text-black">Plan data unavailable. Please check again shortly.</p> : null}
        </div>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Payment and Provisioning Flow</h2>
        <p>
          Flow is: you place order, payment is confirmed, we manually verify, then create VM infrastructure and provision your server. Because cloud
          resources are allocated after payment, completed orders are final under our refund policy.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Custom Setup Notes</h2>
        <p>
          If you need custom setup, add complete instructions in checkout notes. Missing or unclear notes may result in standard/default provisioning.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Platform Relationship Notice</h2>
        <p>
          Minecraft Host provides independent server creation and hosting services. We are not affiliated with, endorsed by, or officially linked to
          Mojang Studios or Microsoft.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Renewals</h2>
        <p>
          You can renew from your dashboard before expiry. If service expires, reactivation may still be possible depending on retention status and
          resource availability.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Taxes and Fees</h2>
        <p>Checkout totals may include applicable taxes/fees based on your region and payment-provider requirements.</p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Related Policies</h2>
        <p className="text-black">
          See our <Link href="/refund-policy" className="text-black underline">Refund Policy</Link>,{' '}
          <Link href="/terms" className="text-black underline">Terms and Conditions</Link>, and{' '}
          <Link href="/privacy" className="text-black underline">Privacy Policy</Link>.
        </p>
      </section>
    </div>
  );
}


