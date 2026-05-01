'use client';

import { useToastStore } from '@/store/toastStore';

export function ToastViewport() {
  const { toasts, removeToast } = useToastStore();

  if (!toasts.length) return null;

  return (
    <div className="pointer-events-none fixed right-4 top-20 z-[120] flex w-[min(92vw,360px)] flex-col gap-2">
      {toasts.map((toast) => (
        <button
          key={toast.id}
          type="button"
          onClick={() => removeToast(toast.id)}
          className={`pointer-events-auto w-full rounded-lg border px-3 py-2 text-left text-sm shadow-md ${
            toast.type === 'error'
              ? 'border-red-300 bg-red-50 text-red-900'
              : toast.type === 'success'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-blue-300 bg-blue-50 text-blue-900'
          }`}
        >
          {toast.message}
        </button>
      ))}
    </div>
  );
}

