'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { apiDelete, apiGet, apiPut } from '@/lib/api';
import type { CouponPoster } from '@/lib/types';
import { useAuthStore } from '@/store/authStore';

export default function CouponCreationPage() {
  const router = useRouter();
  const { user, loading, hydrate } = useAuthStore();
  const [posterBusy, setPosterBusy] = useState(false);
  const [posterMessage, setPosterMessage] = useState('');
  const [posters, setPosters] = useState<CouponPoster[]>([]);
  const [posterFileName, setPosterFileName] = useState('');

  async function loadCoupons() {
    const posterRes = await apiGet<{ posters: CouponPoster[] }>('/admin/coupon-poster');
    setPosters(posterRes.posters || []);
  }

  function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
    });
  }

  function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new window.Image();
      img.onload = () => {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
        URL.revokeObjectURL(objectUrl);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Invalid image file'));
      };
      img.src = objectUrl;
    });
  }

  useEffect(() => {
    hydrate().catch(() => {});
  }, [hydrate]);

  useEffect(() => {
    if (loading) return;
    if (!user) return void router.replace('/admin/login');
    if (user.role !== 'admin') return void router.replace('/dashboard');
    loadCoupons().catch(console.error);
  }, [loading, user, router]);

  async function uploadPoster() {
    if (!posterFileName) return;
    const input = document.getElementById('coupon-poster-file') as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) {
      setPosterMessage('Please pick an image first.');
      return;
    }

    setPosterBusy(true);
    setPosterMessage('');
    try {
      const { width, height } = await readImageDimensions(file);
      if (width !== 2560 || height !== 1440) {
        setPosterMessage('Poster must be exactly 2560 × 1440.');
        return;
      }
      const imageData = await fileToDataUrl(file);
      await apiPut<{ posters: CouponPoster[] }>('/admin/coupon-poster', { imageData, fileName: file.name });
      setPosterMessage('Coupon poster uploaded.');
      await loadCoupons();
      if (input) input.value = '';
      setPosterFileName('');
    } catch (error) {
      setPosterMessage(error instanceof Error ? error.message : 'Could not upload poster');
    } finally {
      setPosterBusy(false);
    }
  }

  async function deletePoster(posterId?: string) {
    setPosterBusy(true);
    setPosterMessage('');
    try {
      const query = posterId ? `?posterId=${encodeURIComponent(posterId)}` : '';
      await apiDelete<{ success: boolean }>(`/admin/coupon-poster${query}`);
      setPosterMessage('Coupon poster deleted.');
      await loadCoupons();
    } catch (error) {
      setPosterMessage(error instanceof Error ? error.message : 'Could not delete poster');
    } finally {
      setPosterBusy(false);
    }
  }

  if (loading || !user || user.role !== 'admin') {
    return (
      <div className="min-h-[calc(100vh-72px)] px-4 pb-10 pt-6">
        <div className="mx-auto max-w-5xl rounded-xl border border-gray-300 bg-white p-8 text-center text-black">Checking admin access...</div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <section className="rounded-xl border border-gray-300 bg-white p-5">
        <h2 className="text-lg font-semibold text-black">Coupon Poster Popup</h2>
        <p className="mt-1 text-sm text-black">This poster appears on user dashboard once per day when active coupons exist.</p>
        <p className="mt-1 text-xs text-black">Required image size: 2560 × 1440</p>
        <p className="mt-1 text-xs text-black">Maximum posters: 2</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            id="coupon-poster-file"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="minecraft-input max-w-sm"
            onChange={(e) => setPosterFileName(e.target.files?.[0]?.name || '')}
            disabled={posterBusy || posters.length >= 2}
          />
          <button
            type="button"
            className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-medium text-black shadow-sm hover:-translate-y-0.5 hover:border-blue-500 hover:bg-blue-50 disabled:opacity-50"
            onClick={() => uploadPoster().catch(console.error)}
            disabled={posterBusy || posters.length >= 2}
          >
            Upload Poster
          </button>
          <button
            type="button"
            className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-black shadow-sm hover:-translate-y-0.5 hover:border-red-500 hover:bg-red-50 disabled:opacity-50"
            onClick={() => deletePoster().catch(console.error)}
            disabled={posterBusy || posters.length === 0}
          >
            Delete All
          </button>
        </div>
        {posters.length >= 2 ? <p className="mt-2 text-xs text-black">Limit reached. Delete one poster before uploading another.</p> : null}
        {posterFileName ? <p className="mt-2 text-xs text-black">Selected: {posterFileName}</p> : null}
        {posterMessage ? <p className="mt-2 text-sm text-black">{posterMessage}</p> : null}
        {posters.length > 0 ? (
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {posters.map((poster, index) => (
              <div key={poster._id || String(index)} className="rounded-lg border border-gray-300 bg-white p-2">
                <p className="mb-2 text-xs text-black">Poster {index + 1}</p>
                <Image src={poster.imageData} alt={`Coupon poster preview ${index + 1}`} width={1200} height={800} className="max-h-56 w-full rounded-md object-contain" />
                <button
                  type="button"
                  className="mt-2 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-black hover:border-red-500 hover:bg-red-50 disabled:opacity-50"
                  onClick={() => deletePoster(poster._id).catch(console.error)}
                  disabled={posterBusy}
                >
                  Delete This Poster
                </button>
              </div>
            ))}
          </div>
        ) : <p className="mt-3 text-sm text-black">No active coupon poster.</p>}
      </section>

    </div>
  );
}
