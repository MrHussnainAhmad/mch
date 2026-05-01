'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, RefreshCw, Users } from 'lucide-react';
import { apiGet, apiPost } from '@/lib/api';
import type { Latecomer } from '@/lib/types';
import { useAuthStore } from '@/store/authStore';

const MAX_LATECOMER_EMAILS_PER_BATCH = 200;

export default function AdminLatecommersPage() {
  const router = useRouter();
  const { user, loading, hydrate } = useAuthStore();
  const [latecomers, setLatecomers] = useState<Latecomer[]>([]);
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [notifySubject, setNotifySubject] = useState('Server slots available again');
  const [notifyMessage, setNotifyMessage] = useState(
    `Looks like you forgot us, but we never forgot you.\n\nGreat news: server slots are available again at Minecraft Host.\nClaim your spot now before all slots are taken.\n\nWebsite: https://minecrafthost.app\n\nSee you in-game,\nMinecraft Host Team`
  );
  const [busy, setBusy] = useState(false);

  const allEmails = latecomers.map((entry) => entry.email);
  const allSelected = allEmails.length > 0 && allEmails.every((email) => selectedEmails.includes(email));

  const load = useCallback(async () => {
    const res = await apiGet<{ latecomers: Latecomer[] }>('/admin/latecomers');
    setLatecomers(res.latecomers);
  }, []);

  useEffect(() => {
    hydrate().catch(() => {});
  }, [hydrate]);

  useEffect(() => {
    if (loading) return;
    if (!user) return void router.replace('/admin/login');
    if (user.role !== 'admin') return void router.replace('/dashboard');
    load().catch(console.error);
  }, [loading, user, router, load]);

  async function notifyLatecomers() {
    if (!selectedEmails.length || !notifyMessage.trim()) return;
    setBusy(true);
    try {
      await apiPost('/admin/latecomers/notify', {
        emails: selectedEmails,
        subject: notifySubject.trim() || 'Server slots available again',
        message: notifyMessage.trim(),
      });
      setSelectedEmails([]);
      setNotifyMessage('');
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function deleteLatecomer(id: string) {
    setBusy(true);
    try {
      await fetch(`/backend-api/admin/latecomers/${id}`, { method: 'DELETE', credentials: 'include' });
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (loading || !user || user.role !== 'admin') {
    return (
      <div className="min-h-[calc(100vh-72px)] bg-white px-4 pb-10 pt-6">
        <div className="mx-auto max-w-7xl rounded-xl border border-gray-300 bg-white p-8 text-center text-black">Checking admin access...</div>
      </div>
    );
  }

  return (
    <div className="admin-shell min-h-[calc(100vh-72px)] bg-white pb-10 pt-6">
      <div className="mx-auto w-full max-w-[1400px] space-y-6 px-4 md:px-6">
        <section className="admin-card rounded-2xl p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users size={18} className="text-black" />
              <h1 className="text-xl font-semibold text-black">Latecommers</h1>
            </div>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-black hover:bg-gray-50"
              onClick={() => load().catch(console.error)}
              disabled={busy}
            >
              <RefreshCw size={14} />
              Refresh
            </button>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="admin-card rounded-xl p-4">
              <div className="mb-3 flex items-center gap-2">
                <Mail size={16} className="text-black" />
                <h2 className="text-lg font-semibold text-black">Notify Selected</h2>
              </div>
              <input className="minecraft-input" placeholder="Email subject" value={notifySubject} onChange={(e) => setNotifySubject(e.target.value)} />
              <textarea
                className="minecraft-textarea mt-2"
                rows={5}
                placeholder="Type message to selected users..."
                value={notifyMessage}
                onChange={(e) => setNotifyMessage(e.target.value)}
              />
              <button
                type="button"
                className="mt-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-black hover:bg-gray-50 disabled:opacity-50"
                disabled={!selectedEmails.length || selectedEmails.length > MAX_LATECOMER_EMAILS_PER_BATCH || !notifyMessage.trim() || busy}
                onClick={() => notifyLatecomers().catch(console.error)}
              >
                Send Email To Selected ({selectedEmails.length})
              </button>
              <p className="mt-2 text-xs text-gray-600">Max send per batch: {MAX_LATECOMER_EMAILS_PER_BATCH} emails.</p>
            </div>

            <div className="admin-card rounded-xl p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-black">Emails ({latecomers.length})</p>
                <button
                  type="button"
                  className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs text-black hover:bg-gray-50"
                  onClick={() => setSelectedEmails(allSelected ? [] : allEmails)}
                  disabled={busy || latecomers.length === 0}
                >
                  {allSelected ? 'Uncheck All' : 'Check All'}
                </button>
              </div>
              <div className="max-h-[460px] space-y-2 overflow-y-auto pr-1">
                {latecomers.map((entry) => (
                  <div key={entry._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-300 bg-white p-3 text-sm">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedEmails.includes(entry.email)}
                        onChange={(e) => {
                          setSelectedEmails((prev) =>
                            e.target.checked ? [...new Set([...prev, entry.email])] : prev.filter((email) => email !== entry.email)
                          );
                        }}
                      />
                      <span className="text-black">{entry.email}</span>
                    </label>
                    <button
                      type="button"
                      className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs text-black hover:bg-gray-50"
                      onClick={() => deleteLatecomer(entry._id).catch(console.error)}
                    >
                      Delete
                    </button>
                  </div>
                ))}
                {latecomers.length === 0 ? <p className="text-sm text-gray-600">No latecomers yet.</p> : null}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
