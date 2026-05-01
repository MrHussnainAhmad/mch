'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { apiPost } from '@/lib/api';
import type { User } from '@/lib/types';
import { useAuthStore } from '@/store/authStore';

export default function AdminLoginPage() {
  const router = useRouter();
  const setUser = useAuthStore((state) => state.setUser);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ email: '', password: '' });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const result = await apiPost<{ user: User }>('/auth/admin/login', form);
      setUser(result.user);
      router.push('/admin');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Admin login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-shell relative -mx-4 -mt-8 min-h-[calc(100vh-72px)] bg-white px-4 pb-10 pt-8 md:-mx-6 md:px-6">
      <div className="mx-auto w-full max-w-md space-y-4">
        <div className="text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-gray-300 bg-white px-3 py-1 text-xs text-black">
            <ShieldCheck size={13} />
            Admin Access
          </p>
          <p className="mt-2 text-sm text-black">Only pre-seeded admin accounts can sign in here.</p>
        </div>

        <div className="admin-card rounded-2xl p-6">
          <h1 className="mb-4 text-xl font-semibold text-black">Admin Login</h1>
          <form className="space-y-4" onSubmit={submit}>
            <label className="block">
              <span className="text-sm font-medium text-black">Email</span>
              <input
                type="email"
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-black outline-none focus:border-black"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                required
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-black">Password</span>
              <div className="relative mt-1">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 pr-11 text-black outline-none focus:border-black"
                  value={form.password}
                  onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                  required
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-black hover:text-gray-700"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {error ? <p className="text-sm text-black">{error}</p> : null}

            <button
              type="submit"
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-black hover:bg-gray-50 disabled:opacity-70"
              disabled={loading}
            >
              {loading ? 'Checking...' : 'Login as Admin'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}



