import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms and Conditions | Minecraft Host',
  description: 'Read the Terms and Conditions for using Minecraft Host Minecraft hosting services.',
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 rounded-xl border border-gray-300 bg-white p-6 text-black">
      <header>
        <h1 className="text-3xl font-bold text-black">Terms and Conditions</h1>
        <p className="mt-2 text-sm text-black">Last updated: April 27, 2026</p>
      </header>

      <section className="space-y-3 text-sm leading-7">
        <p>
          These Terms and Conditions govern your use of Minecraft Host services, including website access, account registration, and Minecraft hosting
          purchases. By using Minecraft Host, you agree to these terms.
        </p>
        <p>
          You are responsible for activity on your account, including keeping your credentials secure and ensuring your use complies with applicable
          law.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Service Scope</h2>
        <p>
          Minecraft Host provides managed Minecraft server deployment and lifecycle support. We provision services on third-party cloud infrastructure
          (including platforms such as DigitalOcean and Microsoft Azure), primarily through manual workflow to maintain quality control.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Independence Notice</h2>
        <p>
          Minecraft Host independently creates and hosts servers for customers. Minecraft Host is not affiliated with, endorsed by, or directly linked to Mojang
          Studios or Microsoft.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Acceptable Use</h2>
        <p>
          You may not use Minecraft Host for unlawful activity, abuse, malware distribution, harassment, denial-of-service attacks, or any activity that
          threatens service stability.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Payments and Renewals</h2>
        <p>
          Payment confirms your order authorization and provisioning start. Once paid, the order is final and non-refundable except where required by
          applicable law. Active services may require renewal to continue operation. Details are listed in the{' '}
          <Link href="/billing-pricing" className="text-black underline">Billing & Pricing page</Link>.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Customer Notes and Configuration Responsibility</h2>
        <p>
          If you need custom server setup, you must provide clear instructions in the order notes before checkout. If required notes are not provided, we
          will provision based on default plan behavior and standard deployment assumptions.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Provisioning Finality</h2>
        <p>
          After payment confirmation, infrastructure resources may be allocated immediately and related provider costs may be incurred. Minecraft Host is not
          obligated to reverse, rollback, or cancel allocated infrastructure once provisioning has begun.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Suspension and Termination</h2>
        <p>
          We may suspend or terminate accounts that violate these terms or create operational/security risk. Termination may result in data/service
          removal after a retention period.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Liability</h2>
        <p>
          Services are provided on an as-available basis. To the maximum extent permitted by law, Minecraft Host is not liable for indirect or consequential
          damages arising from downtime, external attacks, or user-side misconfiguration.
        </p>
      </section>
    </div>
  );
}


