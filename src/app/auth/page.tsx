'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { BlockPanel } from '@/components/ui/BlockPanel';
import { PixelButton } from '@/components/ui/PixelButton';
import { apiPost } from '@/lib/api';
import type { User } from '@/lib/types';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';

type Mode = 'login' | 'signup';

export default function AuthPage() {
  const router = useRouter();
  const setUser = useAuthStore((state) => state.setUser);
  const pushToast = useToastStore((state) => state.pushToast);
  const [mode, setMode] = useState<Mode>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      let authResponse: { user: User };
      if (mode === 'signup') {
        authResponse = await apiPost<{ user: User }>('/auth/signup', form);
        pushToast('Account created successfully.', 'success');
      } else {
        authResponse = await apiPost<{ user: User }>('/auth/login', { email: form.email, password: form.password });
        pushToast('Logged in successfully.', 'success');
      }
      setUser(authResponse.user);
      router.push('/dashboard');
      router.refresh();
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Authentication failed';
      setError(message);
      pushToast(message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-center">
        <BlockPanel className="min-h-[430px] bg-white">
          <p className="pixel-title text-xs text-black">Welcome To Minecraft Host</p>
          <h1 className="mt-3 text-4xl font-bold text-black">Build your world. We handle the infrastructure.</h1>
          <p className="mt-3 text-black">Sign in to deploy, renew, and manage your hosted Minecraft servers with live provisioning updates.</p>
          <div className="mt-6 space-y-2 text-sm text-black">
            <p>Manual setup for better ping quality</p>
            <p>Tracked payment and provisioning lifecycle</p>
            <p>Fast renewals and status visibility</p>
          </div>
        </BlockPanel>

        <BlockPanel className="bg-white">
          <h2 className="pixel-title mb-5 text-sm text-black">{mode === 'signup' ? 'Create Account' : 'Login'}</h2>
          <div className="mb-5 grid grid-cols-2 gap-2">
            <PixelButton className={mode === 'login' ? '' : 'bg-white text-black'} onClick={() => setMode('login')}>Login</PixelButton>
            <PixelButton className={mode === 'signup' ? '' : 'bg-white text-black'} onClick={() => setMode('signup')}>Sign Up</PixelButton>
          </div>

          <form className="space-y-4" onSubmit={submit}>
            {mode === 'signup' ? <label className="block"><span>Name</span><input className="minecraft-input mt-1" value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} required /></label> : null}
            <label className="block"><span>Email</span><input type="email" className="minecraft-input mt-1" value={form.email} onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))} required /></label>
            <label className="block"><span>Password</span><div className="relative mt-1"><input type={showPassword ? 'text' : 'password'} className="minecraft-input pr-11" value={form.password} onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))} required /><button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 text-black hover:text-black" onClick={() => setShowPassword((prev) => !prev)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
            {mode === 'signup' ? <label className="block"><span>Confirm Password</span><div className="relative mt-1"><input type={showConfirmPassword ? 'text' : 'password'} className="minecraft-input pr-11" value={form.confirmPassword} onChange={(e) => setForm((prev) => ({ ...prev, confirmPassword: e.target.value }))} required /><button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 text-black hover:text-black" onClick={() => setShowConfirmPassword((prev) => !prev)}>{showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label> : null}
            {error ? <p className="text-sm text-black">{error}</p> : null}
            <PixelButton className="w-full" disabled={loading}>{loading ? 'Please wait...' : mode === 'signup' ? 'Create Account' : 'Login'}</PixelButton>
          </form>
        </BlockPanel>
      </div>
    </div>
  );
}


