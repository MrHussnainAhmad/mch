import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy | Minecraft Host',
  description: 'Read how Minecraft Host collects, uses, and protects your data.',
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 rounded-xl border border-gray-300 bg-white p-6 text-black">
      <header>
        <h1 className="text-3xl font-bold text-black">Privacy Policy</h1>
        <p className="mt-2 text-sm text-black">Last updated: April 27, 2026</p>
      </header>

      <section className="space-y-3 text-sm leading-7">
        <p>
          Minecraft Host collects only data needed to deliver hosting services, process payments, provide support, and maintain platform security.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Information We Collect</h2>
        <p>We may collect account profile data (name/email), order configuration data, payment references, and service lifecycle events.</p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">How We Use Data</h2>
        <p>
          We use data to create/manage servers, process transactions, send operational emails (welcome, payment, status, expiry), detect abuse, and improve
          service reliability.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Sharing and Processors</h2>
        <p>
          We may share limited data with trusted processors required for service delivery, such as payment providers and email infrastructure. We do not
          sell personal data.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Infrastructure Providers</h2>
        <p>
          To deliver service, configuration and deployment metadata may be processed through cloud infrastructure providers (for example DigitalOcean and
          Microsoft Azure) and related service tooling required for VM/server lifecycle operations.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Security and Retention</h2>
        <p>
          We use technical and administrative safeguards to protect your information. Data is retained only as long as needed for legal, accounting,
          security, and operational reasons.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-7">
        <h2 className="text-lg font-semibold text-black">Your Rights</h2>
        <p>
          Depending on your jurisdiction, you may request access, correction, or deletion of your personal data. Contact support to submit a privacy
          request.
        </p>
      </section>
    </div>
  );
}


