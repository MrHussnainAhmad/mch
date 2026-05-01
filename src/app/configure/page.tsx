'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BlockPanel } from '@/components/ui/BlockPanel';
import { PixelButton } from '@/components/ui/PixelButton';
import { Modal } from '@/components/ui/Modal';
import { apiGet, apiPost } from '@/lib/api';
import type { Plan } from '@/lib/types';
import { getPlanHoverText } from '@/lib/planHoverText';
import { cpuLabel, isCustomPlan, ramLabel, storageLabel } from '@/lib/planSpec';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';

const regions = [
  'East US','West US','Australia East','North Europe','West Europe','UK South','South Africa North','Central India','East Asia','Japan East','Korea Central','Canada Central','France Central','Qatar Central','Norway East','Switzerland North','Brazil South','New York','San Francisco','Atlanta','Richmond','Toronto','London','Frankfurt','Amsterdam','Singapore','Bangalore','Sydney',
];
const javaViewDistanceOptions = Array.from({ length: 30 }, (_, i) => i + 3);
const bedrockViewDistanceOptions = [5, 6, 8, 10, 12, 16, 20, 24, 28, 32];
const javaSimulationDistanceOptions = Array.from({ length: 30 }, (_, i) => i + 3);
const bedrockTickDistanceOptions = Array.from({ length: 9 }, (_, i) => i + 4);

export default function ConfigurePage() {
  const router = useRouter();
  const { user, loading: authLoading, hydrate } = useAuthStore();
  const pushToast = useToastStore((state) => state.pushToast);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [serversLeft, setServersLeft] = useState<number>(0);
  const [latecomerEmail, setLatecomerEmail] = useState('');
  const [showSoldOut, setShowSoldOut] = useState(false);
  const [showNotifySaved, setShowNotifySaved] = useState(false);
  const [form, setForm] = useState({
    serverName: '', edition: 'Java', version: '1.21.4', difficulty: 'Normal', hardcore: false,
    maxPlayers: 10, viewDistance: 10, simulationDistance: 10, onlineMode: true,
    wantsWorldByEndOfPlan: false, acceptedLegalTerms: false, seed: '', region: regions[0], notes: '',
  });

  useEffect(() => { hydrate().catch(() => {}); }, [hydrate]);
  useEffect(() => {
    if (authLoading) return;
    if (!user) return void router.replace('/auth');
    if (user.role === 'admin') return void router.replace('/admin');
  }, [authLoading, user, router]);

  useEffect(() => {
    apiGet<{ plans: Plan[] }>('/plans').then((res) => {
      const sortedPlans = [...res.plans].sort((a, b) => Number(a.price) - Number(b.price));
      setPlans(sortedPlans);
      const requestedPlanId = new URLSearchParams(window.location.search).get('planId');
      if (requestedPlanId && sortedPlans.some((plan) => plan._id === requestedPlanId)) return setSelectedPlanId(requestedPlanId);
      if (sortedPlans[0]) setSelectedPlanId(sortedPlans[0]._id);
    });
    apiGet<{ serversLeft: number }>('/plans/availability')
      .then((res) => setServersLeft(res.serversLeft))
      .catch(() => setServersLeft(0));
  }, []);

  const selectedPlan = useMemo(() => plans.find((plan) => plan._id === selectedPlanId), [plans, selectedPlanId]);
  const viewDistanceOptions = form.edition === 'Java' ? javaViewDistanceOptions : bedrockViewDistanceOptions;
  const simulationDistanceOptions = form.edition === 'Java' ? javaSimulationDistanceOptions : bedrockTickDistanceOptions;

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      viewDistance: viewDistanceOptions.includes(prev.viewDistance) ? prev.viewDistance : viewDistanceOptions[0],
      simulationDistance: simulationDistanceOptions.includes(prev.simulationDistance) ? prev.simulationDistance : simulationDistanceOptions[0],
    }));
  }, [form.edition, viewDistanceOptions, simulationDistanceOptions]);

  async function placeOrder() {
    if (serversLeft <= 0) {
      setShowSoldOut(true);
      return;
    }
    if (!selectedPlan) return;
    const trimmedServerName = form.serverName.trim();
    if (trimmedServerName.length < 2) {
      const message = 'Server name must be at least 2 characters.';
      setError(message);
      pushToast(message, 'error');
      return;
    }
    if (!form.acceptedLegalTerms) {
      const message = 'You must accept Terms, Policies, and Refund Terms before purchase.';
      setError(message);
      pushToast(message, 'error');
      return;
    }
    if (selectedPlan && isCustomPlan(selectedPlan) && !form.notes.trim()) {
      const message = 'This plan has custom specs. Please add details in Notes.';
      setError(message);
      pushToast(message, 'error');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const orderResponse = await apiPost<{ order: { id: string } }>('/orders', {
        ...form,
        serverName: trimmedServerName,
        notes: form.notes.trim(),
        edition: form.edition as 'Java' | 'Bedrock',
        difficulty: form.difficulty as 'Peaceful' | 'Easy' | 'Normal' | 'Hard',
        planId: selectedPlan._id,
      });
      const checkout = await apiPost<{ checkoutUrl: string }>('/create-checkout', { orderId: orderResponse.order.id });
      window.location.href = checkout.checkoutUrl;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not create order. Please try again.';
      if (message.toLowerCase().includes('out of servers')) {
        setShowSoldOut(true);
      }
      setError(message);
      pushToast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function saveLatecomer() {
    if (!latecomerEmail.trim()) return;
    try {
      await apiPost('/plans/latecomers', { email: latecomerEmail.trim() });
      setShowNotifySaved(true);
      setLatecomerEmail('');
      setShowSoldOut(false);
      pushToast('You will be notified when slots open.', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save email';
      setError(message);
      pushToast(message, 'error');
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.45fr_0.95fr]">
      <BlockPanel>
        <h1 className="pixel-title">Server Configuration</h1>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label>
            <span>Server Name</span>
            <input className="minecraft-input mt-1" value={form.serverName} onChange={(e) => setForm({ ...form, serverName: e.target.value })} />
            <p className="mt-1 text-xs text-black">Choose Wisely Non-Change able</p>
          </label>
          <label><span>Minecraft Version</span><select className="minecraft-select mt-1" value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })}>{['1.21.4','1.21.1','1.20.6','1.19.4'].map((v) => <option key={v}>{v}</option>)}</select></label>
          <label><span>Edition</span><select className="minecraft-select mt-1" value={form.edition} onChange={(e) => setForm({ ...form, edition: e.target.value })}><option>Java</option><option>Bedrock</option></select></label>
          <label><span>Difficulty</span><select className="minecraft-select mt-1" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>{['Peaceful','Easy','Normal','Hard'].map((d) => <option key={d}>{d}</option>)}</select></label>
          <label><span>Region</span><select className="minecraft-select mt-1" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })}>{regions.map((region) => <option key={region}>{region}</option>)}</select></label>
          <div className="space-y-2 pt-6 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.onlineMode} onChange={(e) => setForm({ ...form, onlineMode: e.target.checked })} /> Online Mode (Enable Crack Players? )</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.hardcore} onChange={(e) => setForm({ ...form, hardcore: e.target.checked })} /> Hardcore Mode</label>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <label><span>Max Players: {form.maxPlayers}</span><input className="slider mt-2 w-full" type="range" min={1} max={10} value={form.maxPlayers} onChange={(e) => setForm({ ...form, maxPlayers: Number(e.target.value) })} /></label>
          <label><span>View Distance: {form.viewDistance}</span><select className="minecraft-select mt-1" value={form.viewDistance} onChange={(e) => setForm({ ...form, viewDistance: Number(e.target.value) })}>{viewDistanceOptions.map((v) => <option key={v} value={v}>{v} chunks</option>)}</select></label>
          <label><span>{form.edition === 'Java' ? 'Simulation Distance' : 'Tick Distance'}: {form.simulationDistance}</span><select className="minecraft-select mt-1" value={form.simulationDistance} onChange={(e) => setForm({ ...form, simulationDistance: Number(e.target.value) })}>{simulationDistanceOptions.map((v) => <option key={v} value={v}>{v} chunks</option>)}</select></label>
        </div>

        <div className="mt-4 grid gap-4">
          <label><span>Seed (optional)</span><input className="minecraft-input mt-1" value={form.seed} onChange={(e) => setForm({ ...form, seed: e.target.value })} /></label>
          <label><span>Notes</span><textarea className="minecraft-textarea mt-1" rows={4} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
        </div>
      </BlockPanel>

      <BlockPanel className="h-fit">
        <h2 className="pixel-title">Order Review</h2>
        <p className="mt-2 text-sm text-black">Servers left: {serversLeft}</p>
        <label className="mt-4 block"><span>Plan</span><select className="minecraft-select mt-1" value={selectedPlanId} onChange={(e) => setSelectedPlanId(e.target.value)}>{plans.map((plan) => <option key={plan._id} value={plan._id} title={getPlanHoverText(plan.name)}>{plan.name} - {plan.currency || 'PKR'} {plan.price}/mo</option>)}</select></label>

        {selectedPlan ? (
          <div className="mt-4 rounded-lg border border-gray-300 bg-white p-4 text-sm" title={getPlanHoverText(selectedPlan.name)}>
            <p className="font-semibold text-black">{selectedPlan.name}</p>
            <ul className="mt-1 list-disc pl-5 text-black">
              <li>{cpuLabel(selectedPlan)}</li>
              <li>{ramLabel(selectedPlan)}</li>
              <li>{storageLabel(selectedPlan)}</li>
              <li>{selectedPlan.provider}</li>
            </ul>
            <p className="mt-2 text-lg font-bold text-black">{selectedPlan.currency || 'PKR'} {selectedPlan.price}/month</p>
            {isCustomPlan(selectedPlan) ? <p className="mt-2 text-xs font-semibold text-black">Custom plan: Notes are required with full details.</p> : null}
          </div>
        ) : null}

        <label className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-black">
          <input type="checkbox" checked={form.wantsWorldByEndOfPlan} onChange={(e) => setForm({ ...form, wantsWorldByEndOfPlan: e.target.checked })} className="mt-1" />
          <span>I want world built in server by end of plan.</span>
        </label>

        <label className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-black">
          <input type="checkbox" checked={form.acceptedLegalTerms} onChange={(e) => setForm({ ...form, acceptedLegalTerms: e.target.checked })} className="mt-1" />
          <span>I accept <Link href="/terms" className="text-blue-600 underline hover:text-black">TERMS</Link>, <Link href="/privacy" className="text-blue-600 underline hover:text-black">POLICIES</Link>, and <Link href="/refund-policy" className="text-blue-600 underline hover:text-black">REFUND-TERMS</Link>.</span>
        </label>

        <PixelButton className="mt-4 w-full" onClick={placeOrder} disabled={serversLeft <= 0 || submitting || form.serverName.trim().length < 2}>
          {serversLeft <= 0 ? 'Out of Servers' : submitting ? 'Redirecting...' : 'Buy Now'}
        </PixelButton>
        {error ? <p className="mt-3 text-sm text-black">{error}</p> : null}
        <button className="mt-3 text-sm text-black hover:text-black" onClick={() => router.push('/dashboard')}>Already ordered? Open Dashboard</button>
      </BlockPanel>

      <Modal
        open={showSoldOut}
        title="We are sorry, we are out of servers."
        message="You see we are best, that is why we are out of slots. Drop your email and we can contact you."
        actions={
          <>
            <PixelButton onClick={saveLatecomer}>Notify Me</PixelButton>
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
    </div>
  );
}

