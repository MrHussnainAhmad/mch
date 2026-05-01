'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw, ShieldCheck } from 'lucide-react';
import { io } from 'socket.io-client';
import { apiGet, apiPatch } from '@/lib/api';
import type { HostedServer, Plan, ServerStatus } from '@/lib/types';
import { useAuthStore } from '@/store/authStore';

type Stats = {
  totalUsers: number;
  totalOrders: number;
  activeServers: number;
  expiredServers: number;
  pendingRequests: number;
  monthlyRevenue: number;
  serversLeft: number;
};

type AdminServer = HostedServer & {
  userId?: {
    name?: string;
    email?: string;
  };
  planId?: Plan;
};

type QueueTab = 'All' | 'Pending' | 'Payment Received / Active' | 'Complete / Expired / Cancelled';
const PAGE_SIZE = 10;

const queueTabs: QueueTab[] = ['All', 'Pending', 'Payment Received / Active', 'Complete / Expired / Cancelled'];

const updateableStatuses: ServerStatus[] = [
  'Pending',
  'Payment Received',
  'Processing',
  'Creating Server',
  'Installing',
  'Deploying',
  'Almost Ready',
  'ACTIVE',
  'Complete',
  'Expired',
  'Cancelled',
];

type CompleteWizard = {
  serverId: string;
  serverName: string;
  step: number;
  form: {
    serverIP: string;
    port: string;
    panelURL: string;
    username: string;
    password: string;
  };
  error: string;
} | null;

const wizardSteps = [
  { key: 'serverIP', label: 'Server IP Address', placeholder: 'e.g. 203.0.113.10', required: true, type: 'text' as const },
  { key: 'port', label: 'Port', placeholder: '25565', required: true, type: 'number' as const },
  { key: 'panelURL', label: 'Panel URL (optional)', placeholder: 'https://panel.example.com', required: false, type: 'text' as const },
  { key: 'username', label: 'Panel Username (optional)', placeholder: 'panel-admin', required: false, type: 'text' as const },
  { key: 'password', label: 'Panel Password (optional)', placeholder: '********', required: false, type: 'text' as const },
];

export default function AdminPage() {
  const router = useRouter();
  const { user, loading, hydrate } = useAuthStore();

  const [stats, setStats] = useState<Stats | null>(null);
  const [servers, setServers] = useState<AdminServer[]>([]);
  const [serversLeftInput, setServersLeftInput] = useState('0');

  const [activeTab, setActiveTab] = useState<QueueTab>('All');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [wizard, setWizard] = useState<CompleteWizard>(null);

  const load = useCallback(async () => {
    const [statsRes, serversRes] = await Promise.all([
      apiGet<Stats>('/admin/stats'),
      apiGet<{ servers: AdminServer[] }>('/admin/servers'),
    ]);

    setStats(statsRes);
    setServers(serversRes.servers);
    setServersLeftInput(String(statsRes.serversLeft ?? 0));
  }, []);

  useEffect(() => {
    hydrate().catch(() => {});
  }, [hydrate]);

  useEffect(() => {
    if (loading) return;
    if (!user) return void router.replace('/admin/login');
    if (user.role !== 'admin') return void router.replace('/dashboard');

    load().catch(console.error);

    const socket = io(process.env.NEXT_PUBLIC_API_ORIGIN || 'http://localhost:4000', { withCredentials: true });
    socket.on('status:updated', () => load().catch(console.error));
    socket.on('payment:updated', () => load().catch(console.error));
    return () => {
      socket.disconnect();
    };
  }, [loading, user, router, load]);

  const counts = useMemo(() => {
    const map: Record<QueueTab, number> = {
      All: servers.length,
      Pending: 0,
      'Payment Received / Active': 0,
      'Complete / Expired / Cancelled': 0,
    };

    for (const server of servers) {
      if (server.status === 'Pending') map.Pending += 1;
      else if (['Payment Received', 'Processing', 'Creating Server', 'Installing', 'Deploying', 'Almost Ready', 'ACTIVE'].includes(server.status)) {
        map['Payment Received / Active'] += 1;
      } else if (['Complete', 'Expired', 'Cancelled'].includes(server.status)) {
        map['Complete / Expired / Cancelled'] += 1;
      }
    }

    return map;
  }, [servers]);

  const filteredServers = useMemo(() => {
    let base = servers;

    if (activeTab === 'Pending') {
      base = servers.filter((server) => server.status === 'Pending');
    } else if (activeTab === 'Payment Received / Active') {
      base = servers.filter((server) =>
        ['Payment Received', 'Processing', 'Creating Server', 'Installing', 'Deploying', 'Almost Ready', 'ACTIVE'].includes(server.status)
      );
    } else if (activeTab === 'Complete / Expired / Cancelled') {
      base = servers.filter((server) => ['Complete', 'Expired', 'Cancelled'].includes(server.status));
    }

    return [...base].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [activeTab, servers]);

  const totalPages = Math.max(1, Math.ceil(filteredServers.length / PAGE_SIZE));
  const paginatedServers = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredServers.slice(start, start + PAGE_SIZE);
  }, [filteredServers, page]);

  const paginationWindow = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, start + 4);
    for (let i = start; i <= end; i += 1) pages.push(i);
    return pages;
  }, [page, totalPages]);

  useEffect(() => {
    setPage(1);
  }, [activeTab]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  async function patchStatus(serverId: string, status: ServerStatus, details?: Record<string, string | number>) {
    setBusy(true);
    try {
      await apiPatch(`/admin/servers/${serverId}/status`, { status, details });
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function saveServersLeft() {
    setBusy(true);
    try {
      await apiPatch('/admin/availability', { serversLeft: Number(serversLeftInput) });
      await load();
    } finally {
      setBusy(false);
    }
  }

  function openCompleteWizard(server: AdminServer) {
    setWizard({
      serverId: server._id,
      serverName: server.serverName,
      step: 0,
      form: {
        serverIP: server.serverIP || '',
        port: server.port ? String(server.port) : '25565',
        panelURL: server.panelURL || '',
        username: server.username || '',
        password: '',
      },
      error: '',
    });
  }

  function closeWizard() {
    setWizard(null);
  }

  function nextWizardStep() {
    if (!wizard) return;

    const current = wizardSteps[wizard.step];
    const value = wizard.form[current.key as keyof typeof wizard.form];

    if (current.required && !String(value).trim()) {
      setWizard({ ...wizard, error: `${current.label} is required.` });
      return;
    }

    if (current.key === 'port') {
      const port = Number(wizard.form.port);
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        setWizard({ ...wizard, error: 'Port must be a valid number between 1 and 65535.' });
        return;
      }
    }

    if (wizard.step === wizardSteps.length - 1) {
      patchStatus(wizard.serverId, 'Complete', {
        serverIP: wizard.form.serverIP.trim(),
        port: Number(wizard.form.port),
        panelURL: wizard.form.panelURL.trim(),
        username: wizard.form.username.trim(),
        password: wizard.form.password,
      })
        .then(() => closeWizard())
        .catch((error) => setWizard((prev) => (prev ? { ...prev, error: error instanceof Error ? error.message : 'Could not complete request' } : prev)));
      return;
    }

    setWizard({ ...wizard, step: wizard.step + 1, error: '' });
  }

  function prevWizardStep() {
    if (!wizard) return;
    setWizard({ ...wizard, step: Math.max(0, wizard.step - 1), error: '' });
  }

  if (loading || !user || user.role !== 'admin') {
    return (
      <div className="min-h-[calc(100vh-72px)] px-4 pb-10 pt-6">
        <div className="mx-auto max-w-7xl rounded-xl border border-gray-300 bg-white p-8 text-center text-black">Checking admin access...</div>
      </div>
    );
  }

  return (
    <div className="admin-shell min-h-[calc(100vh-72px)] pb-4 pt-2">
      <div className="mx-auto w-full max-w-[1600px] space-y-3 px-2 md:px-3">
        <section className="admin-card rounded-xl p-3">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-black" />
              <h1 className="text-xl font-semibold text-black">Admin Control Panel</h1>
            </div>
            <div className="flex items-center gap-2 whitespace-nowrap">
              <input
                className="minecraft-input w-[140px]"
                value={serversLeftInput}
                onChange={(e) => setServersLeftInput(e.target.value)}
                type="number"
                min={0}
              />
              <button
                type="button"
                className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-medium text-black shadow-sm hover:-translate-y-0.5 hover:border-blue-500 hover:bg-blue-50"
                onClick={() => saveServersLeft().catch(console.error)}
                disabled={busy}
              >
                Save Slots
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm font-medium text-black shadow-sm hover:-translate-y-0.5 hover:border-emerald-500 hover:bg-emerald-50"
                onClick={() => load().catch(console.error)}
                disabled={busy}
              >
                <RefreshCw size={14} />
                Refresh
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="admin-metric rounded-xl p-4"><p className="text-xs uppercase tracking-wide text-gray-500">Total Users</p><h3 className="mt-1 text-2xl font-semibold text-black">{stats?.totalUsers ?? '-'}</h3></div>
            <div className="admin-metric rounded-xl p-4"><p className="text-xs uppercase tracking-wide text-gray-500">Total Orders</p><h3 className="mt-1 text-2xl font-semibold text-black">{stats?.totalOrders ?? '-'}</h3></div>
            <div className="admin-metric rounded-xl p-4"><p className="text-xs uppercase tracking-wide text-gray-500">Active Servers</p><h3 className="mt-1 text-2xl font-semibold text-black">{stats?.activeServers ?? '-'}</h3></div>
            <div className="admin-metric rounded-xl p-4"><p className="text-xs uppercase tracking-wide text-gray-500">Expired Servers</p><h3 className="mt-1 text-2xl font-semibold text-black">{stats?.expiredServers ?? '-'}</h3></div>
            <div className="admin-metric rounded-xl p-4"><p className="text-xs uppercase tracking-wide text-gray-500">Pending Requests</p><h3 className="mt-1 text-2xl font-semibold text-black">{stats?.pendingRequests ?? '-'}</h3></div>
            <div className="admin-metric rounded-xl p-4"><p className="text-xs uppercase tracking-wide text-gray-500">Monthly Revenue</p><h3 className="mt-1 text-2xl font-semibold text-black">${stats?.monthlyRevenue?.toFixed(2) ?? '-'}</h3></div>
          </div>
        </section>

        <section className="admin-card rounded-xl p-3">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <AlertCircle size={14} />
              Recent orders first. Showing 10 requests per page.
            </div>
            <p className="text-xs text-black">Page {page} of {totalPages}</p>
          </div>

          <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
            {queueTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-medium transition ${
                  activeTab === tab
                    ? 'border-blue-600 bg-gradient-to-r from-blue-50 to-cyan-50 text-blue-900 shadow-sm'
                    : 'border-slate-300 bg-white text-black hover:border-blue-400 hover:bg-blue-50'
                }`}
              >
                {tab} ({counts[tab]})
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {paginatedServers.map((server) => {
              const price = Number(server.planId?.price || 0);
              return (
                <article key={server._id} className="rounded-xl border border-gray-300 bg-white p-3 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold text-black">{server.serverName}</h3>
                      {server.accountClosureIntent === 'delete' ? (
                        <p className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-red-50 px-2 py-0.5 text-sm text-red-700">
                          <span aria-hidden>*</span> Account deletion requested (close VM)
                        </p>
                      ) : null}
                      {server.accountClosureIntent === 'donate' ? (
                        <p className="inline-flex items-center gap-1 rounded-md border border-green-300 bg-green-50 px-2 py-0.5 text-sm text-green-700">
                          <span aria-hidden>*</span> Donated server
                        </p>
                      ) : null}
                      <p className="text-sm text-black">
                        {server.region} | {server.provider} | {server.edition} {server.version}
                        {server.hardcore ? ' | Hardcore' : ''}
                      </p>
                      <p className="mt-1 text-sm text-black">
                        Plan: {server.planId?.name || 'N/A'} (${price.toFixed(2)}) | Owner: {server.userId?.name || 'Unknown'} ({server.userId?.email || 'n/a'})
                      </p>
                      <p className="mt-1 text-sm text-black">World by end of plan: {server.wantsWorldByEndOfPlan ? 'Yes' : 'No'}</p>
                    </div>
                    <div className="text-right">
                      <span className="rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold text-black">{server.status}</span>
                      <p className="mt-2 text-sm font-semibold text-black">${price.toFixed(2)}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {updateableStatuses.map((status) => (
                      <button
                        key={status}
                        type="button"
                        disabled={busy || status === server.status}
                        onClick={() => (status === 'Complete' ? openCompleteWizard(server) : patchStatus(server._id, status))}
                        className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
                          status === server.status
                            ? 'cursor-not-allowed border-slate-300 bg-slate-100 text-black'
                            : 'border-slate-300 bg-white text-black hover:border-blue-400 hover:bg-blue-50'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </article>
              );
            })}

            {filteredServers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white p-4 text-center text-black">
                No requests in the {activeTab} queue.
              </div>
            ) : null}
          </div>

          {filteredServers.length > 0 ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-black">
                Showing {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, filteredServers.length)} of {filteredServers.length}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-black hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                >
                  Prev
                </button>
                {paginationWindow.map((pageNo) => (
                  <button
                    key={pageNo}
                    type="button"
                    onClick={() => setPage(pageNo)}
                    className={`rounded-lg border px-3 py-2 text-sm ${
                      pageNo === page
                        ? 'border-blue-600 bg-gradient-to-r from-blue-50 to-cyan-50 text-blue-900'
                        : 'border-blue-200 bg-white text-black hover:bg-blue-50'
                    }`}
                  >
                    {pageNo}
                  </button>
                ))}
                <button
                  type="button"
                  className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-black hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={page >= totalPages}
                  onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </section>

        {wizard ? (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-lg rounded-2xl border border-gray-300 bg-white p-6 shadow-2xl">
              <p className="text-xs font-semibold uppercase tracking-wide text-black">
                Complete Request | Step {wizard.step + 1} of {wizardSteps.length}
              </p>
              <h3 className="mt-1 text-lg font-semibold text-black">{wizard.serverName}</h3>
              <p className="mt-1 text-sm text-gray-600">Please enter one field at a time. IP and Port are mandatory.</p>

              <div className="mt-4">
                <label className="mb-1 block text-sm font-medium text-black">{wizardSteps[wizard.step].label}</label>
                <input
                  type={wizardSteps[wizard.step].type}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black outline-none focus:border-black"
                  placeholder={wizardSteps[wizard.step].placeholder}
                  value={wizard.form[wizardSteps[wizard.step].key as keyof typeof wizard.form]}
                  onChange={(e) =>
                    setWizard({
                      ...wizard,
                      form: { ...wizard.form, [wizardSteps[wizard.step].key]: e.target.value },
                      error: '',
                    })
                  }
                />
              </div>

              {wizard.error ? <p className="mt-2 text-sm text-black">{wizard.error}</p> : null}

              <div className="mt-5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-black hover:bg-gray-50"
                  onClick={wizard.step === 0 ? closeWizard : prevWizardStep}
                >
                  {wizard.step === 0 ? (
                    'Cancel'
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <ChevronLeft size={14} /> Back
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-black hover:bg-gray-50"
                  onClick={nextWizardStep}
                  disabled={busy}
                >
                  {wizard.step === wizardSteps.length - 1 ? (
                    'Confirm Complete'
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      Next <ChevronRight size={14} />
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
