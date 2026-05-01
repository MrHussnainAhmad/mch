import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import jwt from 'jsonwebtoken';
import { Cpu, Globe2, Sparkles, Timer } from 'lucide-react';
import { BlockPanel } from '@/components/ui/BlockPanel';
import { PixelButton } from '@/components/ui/PixelButton';
import type { Plan } from '@/lib/types';
import { getPlanHoverText } from '@/lib/planHoverText';
import { cpuLabel, ramLabel, storageLabel } from '@/lib/planSpec';

export const metadata: Metadata = {
  title: 'Minecraft Server Hosting | Minecraft Host',
  description: 'Minecraft Host server hosting with manual deployment and live status tracking.',
};

async function getPlans(): Promise<Plan[]> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/plans`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return [...(data.plans ?? [])].sort((a, b) => Number(a.price) - Number(b.price));
  } catch {
    return [];
  }
}

export default async function Home() {
  const cookieStore = await cookies();
  const token = cookieStore.get('authToken')?.value;
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev-jwt-secret') as { role?: 'user' | 'admin' };
      if (payload.role === 'admin') redirect('/admin');
      redirect('/dashboard');
    } catch {}
  }

  const plans = await getPlans();
  const topPlans = plans.slice(0, 3);

  return (
    <div className="space-y-6">
      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <BlockPanel className="p-8">
          <p className="pixel-title">Minecraft Host</p>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight text-black md:text-5xl">Reliable Minecraft Hosting, Managed By Humans</h1>
          <p className="mt-3 max-w-2xl text-sm text-black md:text-base">
            Place your order, we verify payment, provision infrastructure, and deliver your server with clear status tracking.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/auth"><PixelButton>Start Hosting</PixelButton></Link>
            <Link href="/billing-pricing"><PixelButton className="border-gray-300 bg-white text-black hover:border-black hover:text-black">Pricing</PixelButton></Link>
          </div>
        </BlockPanel>

        <BlockPanel className="p-3">
          <Image src="/assets/backgrounds/minecraft-bg.jpg" alt="Minecraft landscape" width={700} height={420} className="h-full w-full rounded-lg object-cover" priority />
        </BlockPanel>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: Cpu, title: 'Manual Provisioning', text: 'Human-checked setup to avoid random broken deployments.' },
          { icon: Globe2, title: 'Global Regions', text: 'Deploy close to your player base for better latency.' },
          { icon: Timer, title: 'Fast Pipeline', text: 'Track each phase from payment to server handover.' },
          { icon: Sparkles, title: 'Clean Delivery', text: 'Simple, predictable setup for creators and communities.' },
        ].map((item) => (
          <BlockPanel key={item.title} className="p-4">
            <item.icon size={18} className="text-black" />
            <h2 className="mt-2 font-semibold text-black">{item.title}</h2>
            <p className="mt-1 text-sm text-black">{item.text}</p>
          </BlockPanel>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <BlockPanel>
          <h2 className="pixel-title">Popular Plans</h2>
          <div className="mt-4 space-y-3">
            {topPlans.map((plan) => (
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
                <p className="font-bold text-black">${plan.price}/mo</p>
              </article>
            ))}
            {topPlans.length === 0 ? <p className="text-sm text-black">No plans available right now.</p> : null}
          </div>
        </BlockPanel>

        <BlockPanel>
          <h2 className="pixel-title">FAQ</h2>
          <div className="mt-4 space-y-3 text-sm text-black">
            <p><strong className="text-black">How fast is setup?</strong><br />Usually 15 minutes to 6 hours depending on queue.</p>
            <p><strong className="text-black">Java and Bedrock?</strong><br />Yes, both are supported in configure flow.</p>
            <p><strong className="text-black">Renewal support?</strong><br />Use dashboard renew before expiry to keep uptime.</p>
          </div>
        </BlockPanel>
      </section>
    </div>
  );
}

