import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Refund Policy | Minecraft Host',
  description: 'Review Minecraft Host refund eligibility and process.',
};

export default function RefundPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 rounded-xl border border-gray-300 bg-white p-6 text-black">
      <header>
        <h1 className="text-3xl font-bold text-black">Refund Policy</h1>
        <p className="mt-2 text-sm text-black">Last updated: April 27, 2026</p>
      </header>

      <section className="space-y-3 text-sm leading-7">
        <p>
          Minecraft Host uses manual provisioning and paid cloud infrastructure (for example DigitalOcean and Microsoft Azure). Once payment is confirmed,
          provisioning work starts and third-party infrastructure costs are committed immediately.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">No-Refund Policy</h2>
        <p>
          All completed payments are final. Minecraft Host does not provide refunds after payment confirmation, including cases where you change your mind,
          no longer need the server, or find another provider.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Why Refunds Are Not Offered</h2>
        <p>
          VM creation and related setup consume billable provider credits that cannot be reversed in a practical, reliable way after deployment starts.
          Because those costs are real and immediate, orders are non-refundable once paid.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Charge Errors</h2>
        <p>
          If you believe there is a duplicate or unauthorized charge, contact support promptly with your order ID and transaction reference. We will
          investigate payment-processing errors, but this does not override the no-refund policy for valid completed orders.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Support and Service Issues</h2>
        <p>
          If you have server issues after purchase, contact us for technical help. We will work on resolving delivery or configuration issues in scope of
          purchased service.
        </p>
      </section>
    </div>
  );
}


