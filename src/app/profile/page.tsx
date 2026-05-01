'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BlockPanel } from '@/components/ui/BlockPanel';
import { PixelButton } from '@/components/ui/PixelButton';
import { Modal } from '@/components/ui/Modal';
import { apiGet } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

type ProfileResponse = {
  user: { id: string; name: string; email: string; role: 'user' | 'admin' };
  currentActivePlans: Array<{ serverId: string; serverName: string; status: string; planName: string }>;
};

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading, hydrate, logout } = useAuthStore();
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [activePlanWarning, setActivePlanWarning] = useState('');
  const [postMessage, setPostMessage] = useState('');
  const [postOpen, setPostOpen] = useState(false);

  useEffect(() => {
    hydrate().catch(() => {});
  }, [hydrate]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/auth');
      return;
    }
    apiGet<ProfileResponse>('/auth/profile')
      .then(setProfile)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load profile'));
  }, [loading, user, router]);

  async function runDelete(action?: 'delete' | 'donate') {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/backend-api/auth/delete-account', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmText, action }),
      });

      const payload = (await response.json().catch(() => ({}))) as { success?: boolean; requiresAction?: boolean; message?: string };

      if (response.status === 409 && payload.requiresAction) {
        setActivePlanWarning(payload.message || 'You have active plans.');
        return;
      }

      if (!response.ok) {
        throw new Error(payload.message || 'Could not delete account');
      }

      if (action === 'donate') {
        setDeleteModalOpen(false);
        setActivePlanWarning('');
        setPostMessage('Thank you for donation. It was good time with you, hope you will return soon.');
        setPostOpen(true);
        setTimeout(async () => {
          await logout().catch(() => {});
          window.location.href = '/';
        }, 3000);
        return;
      }

      setDeleteModalOpen(false);
      setPostMessage('We are sorry if you had problem, we are waiting for you!');
      setPostOpen(true);
      setTimeout(async () => {
        await logout().catch(() => {});
        window.location.href = '/';
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete account');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteAccount() {
    if (confirmText.trim().toLowerCase() !== 'delete') {
      setError('Type "delete" to confirm account deletion');
      return;
    }
    await runDelete();
  }

  if (!profile) {
    return (
      <BlockPanel>
        <p className="text-sm text-black">{error || 'Loading profile...'}</p>
      </BlockPanel>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <BlockPanel>
        <h1 className="pixel-title">Profile</h1>
        <div className="mt-4 space-y-1 text-sm">
          <p><strong>Name:</strong> {profile.user.name}</p>
          <p><strong>Email:</strong> {profile.user.email}</p>
        </div>
      </BlockPanel>

      <BlockPanel>
        <h2 className="pixel-title">Current Active Plans (Max 2)</h2>
        <div className="mt-4 space-y-2 text-sm">
          {profile.currentActivePlans.slice(0, 2).map((plan) => (
            <div key={plan.serverId} className="rounded-lg border border-gray-300 bg-white p-3">
              <p><strong>{plan.planName}</strong> | {plan.serverName}</p>
              <p className="text-black">Status: {plan.status}</p>
            </div>
          ))}
          {profile.currentActivePlans.length === 0 ? <p className="text-black">No active plans.</p> : null}
        </div>
      </BlockPanel>

      <BlockPanel>
        <h2 className="pixel-title">Danger Zone</h2>
        <p className="mt-3 text-sm text-black">
          If you delete your account, this action cannot be undone.
        </p>
        {error ? <p className="mt-2 text-sm text-black">{error}</p> : null}
        <PixelButton className="mt-4 border-red-600 bg-white text-red-600 hover:bg-red-600 hover:text-white" onClick={() => setDeleteModalOpen(true)} disabled={busy}>
          {busy ? 'Processing...' : 'Delete My Account'}
        </PixelButton>
      </BlockPanel>

      <Modal
        open={deleteModalOpen}
        title="Delete Account"
        message="Are you sure you want to delete your account? Type: delete"
        actions={
          <>
            <PixelButton onClick={() => handleDeleteAccount().catch(console.error)} disabled={busy}>Confirm</PixelButton>
            <PixelButton className="border-gray-300 bg-white text-black hover:border-black" onClick={() => { setDeleteModalOpen(false); setActivePlanWarning(''); setError(''); }}>
              Cancel
            </PixelButton>
          </>
        }
      >
        <input
          className="minecraft-input mt-3"
          placeholder="type delete"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
        />
        {activePlanWarning ? (
          <div className="mt-3 rounded-lg border border-gray-300 bg-white p-3 text-sm">
            <p className="text-black">{activePlanWarning}</p>
            <p className="mt-2 text-black">If you delete account, you will lose your plan (non-undo).</p>
            <div className="mt-3 flex gap-2">
              <PixelButton onClick={() => runDelete('delete').catch(console.error)} disabled={busy}>Delete Plan</PixelButton>
              <PixelButton className="border-gray-300 bg-white text-black hover:border-black" onClick={() => runDelete('donate').catch(console.error)} disabled={busy}>
                Donate Plan
              </PixelButton>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={postOpen}
        title="Message"
        message={postMessage}
        actions={<PixelButton onClick={() => setPostOpen(false)}>OK</PixelButton>}
      />
    </div>
  );
}


