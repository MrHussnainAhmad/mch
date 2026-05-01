'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api';
import { cpuLabel, ramLabel, storageLabel } from '@/lib/planSpec';
import type { Plan } from '@/lib/types';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';

type EditablePlan = Plan & {
  active?: boolean;
  lemonVariantId?: string;
};

type VariantModalState = {
  planId: string;
  planName: string;
  value: string;
} | null;

type EditModalState = {
  planId: string;
  name: string;
  type: string;
  provider: string;
  cpu: string;
  ram: string;
  storage: string;
  price: string;
  currency: string;
  lemonVariantId: string;
  features: string;
} | null;

const defaultForm = {
  name: '',
  type: 'standard',
  provider: 'Azure',
  cpu: '1',
  ram: '1',
  storage: '10',
  price: '1',
  currency: 'USD',
  lemonVariantId: '',
  features: '',
  active: true,
};

export default function PlansPage() {
  const router = useRouter();
  const { user, loading, hydrate } = useAuthStore();
  const pushToast = useToastStore((state) => state.pushToast);
  const [plans, setPlans] = useState<EditablePlan[]>([]);
  const [form, setForm] = useState(defaultForm);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [variantModal, setVariantModal] = useState<VariantModalState>(null);
  const [editModal, setEditModal] = useState<EditModalState>(null);
  const isAdmin = user?.role === 'admin';

  const sortedPlans = useMemo(() => [...plans].sort((a, b) => Number(a.price) - Number(b.price)), [plans]);

  const loadPlans = useCallback(async () => {
    if (isAdmin) {
      const res = await apiGet<{ plans: EditablePlan[] }>('/admin/plans');
      setPlans(res.plans || []);
      return;
    }
    const res = await apiGet<{ plans: EditablePlan[] }>('/plans');
    setPlans(res.plans || []);
  }, [isAdmin]);

  useEffect(() => {
    hydrate().catch(() => {});
  }, [hydrate]);

  useEffect(() => {
    if (loading) return;
    loadPlans().catch(console.error);
  }, [loading, loadPlans]);

  async function createPlan(event: FormEvent) {
    event.preventDefault();
    if (!isAdmin) return;

    setBusy(true);
    setMessage('');
    try {
      await apiPost('/admin/plans', {
        name: form.name,
        type: form.type,
        provider: form.provider,
        cpu: Number(form.cpu),
        ram: Number(form.ram),
        storage: Number(form.storage),
        price: Number(form.price),
        currency: form.currency,
        lemonVariantId: form.lemonVariantId,
        features: form.features.split('\n').map((item) => item.trim()).filter(Boolean),
        active: form.active,
      });
      setForm(defaultForm);
      setMessage('Plan created.');
      pushToast('Plan created.', 'success');
      await loadPlans();
    } catch (error) {
      const err = error instanceof Error ? error.message : 'Could not create plan';
      setMessage(err);
      pushToast(err, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function quickToggle(plan: EditablePlan) {
    if (!isAdmin) return;
    setBusy(true);
    setMessage('');
    try {
      await apiPatch(`/admin/plans/${plan._id}`, { active: !plan.active });
      pushToast(`Plan ${plan.active === false ? 'activated' : 'deactivated'}.`, 'success');
      await loadPlans();
    } catch (error) {
      const err = error instanceof Error ? error.message : 'Could not update plan';
      setMessage(err);
      pushToast(err, 'error');
    } finally {
      setBusy(false);
    }
  }

  function openVariantModal(plan: EditablePlan) {
    if (!isAdmin) return;
    setVariantModal({
      planId: plan._id,
      planName: plan.name,
      value: plan.lemonVariantId || '',
    });
  }

  async function saveVariant() {
    if (!variantModal) return;
    if (!variantModal.value.trim()) {
      setMessage('lemonVariantId cannot be empty.');
      pushToast('lemonVariantId cannot be empty.', 'error');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await apiPatch(`/admin/plans/${variantModal.planId}`, { lemonVariantId: variantModal.value.trim() });
      pushToast('Lemon Variant ID updated.', 'success');
      setVariantModal(null);
      await loadPlans();
    } catch (error) {
      const err = error instanceof Error ? error.message : 'Could not update lemonVariantId';
      setMessage(err);
      pushToast(err, 'error');
    } finally {
      setBusy(false);
    }
  }

  function openEditModal(plan: EditablePlan) {
    if (!isAdmin) return;
    if (plan.active !== false) {
      setMessage('Deactivate plan first, then edit details.');
      pushToast('Deactivate plan first, then edit details.', 'error');
      return;
    }

    setEditModal({
      planId: plan._id,
      name: plan.name,
      type: plan.type,
      provider: plan.provider,
      cpu: String(plan.cpu),
      ram: String(plan.ram),
      storage: String(plan.storage),
      price: String(plan.price),
      currency: plan.currency || 'USD',
      lemonVariantId: plan.lemonVariantId || '',
      features: (plan.features || []).join(', '),
    });
  }

  async function saveEditedPlan() {
    if (!editModal) return;
    if (!editModal.lemonVariantId.trim()) {
      setMessage('lemonVariantId cannot be empty.');
      pushToast('lemonVariantId cannot be empty.', 'error');
      return;
    }

    setBusy(true);
    setMessage('');
    try {
      await apiPatch(`/admin/plans/${editModal.planId}`, {
        name: editModal.name.trim(),
        type: editModal.type.trim(),
        provider: editModal.provider.trim(),
        cpu: Number(editModal.cpu),
        ram: Number(editModal.ram),
        storage: Number(editModal.storage),
        price: Number(editModal.price),
        currency: editModal.currency.trim().toUpperCase(),
        lemonVariantId: editModal.lemonVariantId.trim(),
        features: editModal.features.split(',').map((item) => item.trim()).filter(Boolean),
      });
      setMessage('Plan updated.');
      pushToast('Plan updated.', 'success');
      setEditModal(null);
      await loadPlans();
    } catch (error) {
      const err = error instanceof Error ? error.message : 'Could not update plan';
      setMessage(err);
      pushToast(err, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function deletePlan(plan: EditablePlan) {
    if (!isAdmin) return;
    if (!window.confirm(`Delete "${plan.name}"?`)) return;
    setBusy(true);
    setMessage('');
    try {
      await apiDelete(`/admin/plans/${plan._id}`);
      setMessage('Plan deleted.');
      pushToast('Plan deleted.', 'success');
      await loadPlans();
    } catch (error) {
      const err = error instanceof Error ? error.message : 'Could not delete plan';
      setMessage(err);
      pushToast(err, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <section className="rounded-xl border border-gray-300 bg-white p-5">
        <h1 className="text-2xl font-bold text-black">Plans</h1>
        <p className="mt-1 text-sm text-black">
          {isAdmin ? 'Manage plans, pricing, and Lemon variant mapping from here.' : 'Current available plans and pricing.'}
        </p>
      </section>

      {isAdmin ? (
        <section className="rounded-xl border border-gray-300 bg-white p-5">
          <h2 className="text-lg font-semibold text-black">Create Plan</h2>
          <p className="mt-1 text-xs text-black">`lemonVariantId` is required.</p>
          <form className="mt-4 grid gap-3 md:grid-cols-2" onSubmit={createPlan}>
            <input className="minecraft-input" placeholder="Plan Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <input className="minecraft-input" placeholder="Lemon Variant ID" value={form.lemonVariantId} onChange={(e) => setForm({ ...form, lemonVariantId: e.target.value })} required />
            <select className="minecraft-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="standard">standard</option>
              <option value="premium">premium</option>
            </select>
            <select className="minecraft-select" value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })}>
              <option value="Azure">Azure</option>
              <option value="DigitalOcean">DigitalOcean</option>
            </select>
            <input className="minecraft-input" type="number" min="0" step="0.1" placeholder="CPU (0 = Custom)" value={form.cpu} onChange={(e) => setForm({ ...form, cpu: e.target.value })} required />
            <input className="minecraft-input" type="number" min="0" step="0.1" placeholder="RAM (0 = Custom)" value={form.ram} onChange={(e) => setForm({ ...form, ram: e.target.value })} required />
            <input className="minecraft-input" type="number" min="0" step="1" placeholder="Storage (0 = Custom)" value={form.storage} onChange={(e) => setForm({ ...form, storage: e.target.value })} required />
            <input className="minecraft-input" type="number" min="0.01" step="0.01" placeholder="Price" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
            <input className="minecraft-input" placeholder="Currency (USD)" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} />
            <label className="flex items-center gap-2 text-sm text-black"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active</label>
            <textarea className="minecraft-textarea md:col-span-2" rows={3} placeholder="Features (one per line)" value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} />
            <button className="rounded-lg border border-blue-200 bg-white px-4 py-2 text-sm text-black hover:bg-blue-50 disabled:opacity-50" disabled={busy}>
              {busy ? 'Saving...' : 'Create Plan'}
            </button>
          </form>
          {message ? <p className="mt-2 text-sm text-black">{message}</p> : null}
        </section>
      ) : null}

      <section className="rounded-xl border border-gray-300 bg-white p-5">
        <h2 className="text-lg font-semibold text-black">{isAdmin ? 'All Plans' : 'Available Plans'}</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {sortedPlans.map((plan) => (
            <article key={plan._id} className="rounded-lg border border-gray-300 p-3 text-sm text-black">
              <p className="font-semibold">{plan.name}</p>
              <p>{cpuLabel(plan)} | {ramLabel(plan)} | {storageLabel(plan)}</p>
              <p>{plan.provider} | {plan.type}</p>
              <p className="mt-1 font-semibold">{plan.currency || 'USD'} {Number(plan.price).toFixed(2)}/month</p>
              {isAdmin ? (
                <>
                  <p className="mt-1 break-all text-xs">Variant: {plan.lemonVariantId || '-'}</p>
                  <p className="text-xs">Status: {plan.active === false ? 'Inactive' : 'Active'}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-50" onClick={() => openEditModal(plan)} disabled={busy}>Edit Plan</button>
                    <button className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-50" onClick={() => openVariantModal(plan)} disabled={busy}>Edit Variant</button>
                    <button className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-50" onClick={() => quickToggle(plan).catch(console.error)} disabled={busy}>
                      {plan.active === false ? 'Activate' : 'Deactivate'}
                    </button>
                    <button className="rounded border border-red-300 px-2 py-1 text-xs hover:bg-red-50" onClick={() => deletePlan(plan).catch(console.error)} disabled={busy}>Delete</button>
                  </div>
                </>
              ) : null}
            </article>
          ))}
          {sortedPlans.length === 0 ? <p className="text-sm text-black">No plans found.</p> : null}
        </div>
      </section>

      {!user ? (
        <section className="rounded-xl border border-gray-300 bg-white p-5 text-sm text-black">
          Want to purchase? <button className="underline" onClick={() => router.push('/auth')}>Login / Sign Up</button>
        </section>
      ) : null}

      {variantModal ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-xl border border-gray-300 bg-white p-5 shadow-xl">
            <h3 className="text-lg font-semibold text-black">Edit Variant</h3>
            <p className="mt-1 text-sm text-black">{variantModal.planName}</p>
            <label className="mt-3 block">
              <span className="text-sm text-black">Lemon Variant ID</span>
              <input
                className="minecraft-input mt-1"
                value={variantModal.value}
                onChange={(e) => setVariantModal({ ...variantModal, value: e.target.value })}
              />
            </label>
            <div className="mt-4 flex gap-2">
              <button className="rounded border border-gray-300 px-3 py-2 text-sm text-black hover:bg-gray-50" onClick={() => setVariantModal(null)} disabled={busy}>Cancel</button>
              <button className="rounded border border-blue-300 px-3 py-2 text-sm text-black hover:bg-blue-50" onClick={() => saveVariant().catch(console.error)} disabled={busy}>
                {busy ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {editModal ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-gray-300 bg-white p-5 shadow-xl">
            <h3 className="text-lg font-semibold text-black">Edit Plan</h3>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <input className="minecraft-input" placeholder="Plan Name" value={editModal.name} onChange={(e) => setEditModal({ ...editModal, name: e.target.value })} />
              <input className="minecraft-input" placeholder="Lemon Variant ID" value={editModal.lemonVariantId} onChange={(e) => setEditModal({ ...editModal, lemonVariantId: e.target.value })} />
              <select className="minecraft-select" value={editModal.type} onChange={(e) => setEditModal({ ...editModal, type: e.target.value })}>
                <option value="standard">standard</option>
                <option value="premium">premium</option>
              </select>
              <select className="minecraft-select" value={editModal.provider} onChange={(e) => setEditModal({ ...editModal, provider: e.target.value })}>
                <option value="Azure">Azure</option>
                <option value="DigitalOcean">DigitalOcean</option>
              </select>
              <input className="minecraft-input" type="number" min="0" step="0.1" placeholder="CPU" value={editModal.cpu} onChange={(e) => setEditModal({ ...editModal, cpu: e.target.value })} />
              <input className="minecraft-input" type="number" min="0" step="0.1" placeholder="RAM" value={editModal.ram} onChange={(e) => setEditModal({ ...editModal, ram: e.target.value })} />
              <input className="minecraft-input" type="number" min="0" step="1" placeholder="Storage" value={editModal.storage} onChange={(e) => setEditModal({ ...editModal, storage: e.target.value })} />
              <input className="minecraft-input" type="number" min="0.01" step="0.01" placeholder="Price" value={editModal.price} onChange={(e) => setEditModal({ ...editModal, price: e.target.value })} />
              <input className="minecraft-input" placeholder="Currency" value={editModal.currency} onChange={(e) => setEditModal({ ...editModal, currency: e.target.value.toUpperCase() })} />
              <input className="minecraft-input" placeholder="Features (comma separated)" value={editModal.features} onChange={(e) => setEditModal({ ...editModal, features: e.target.value })} />
            </div>
            <div className="mt-4 flex gap-2">
              <button className="rounded border border-gray-300 px-3 py-2 text-sm text-black hover:bg-gray-50" onClick={() => setEditModal(null)} disabled={busy}>Cancel</button>
              <button className="rounded border border-blue-300 px-3 py-2 text-sm text-black hover:bg-blue-50" onClick={() => saveEditedPlan().catch(console.error)} disabled={busy}>
                {busy ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
