import { clsx } from 'clsx';
import type { ButtonHTMLAttributes } from 'react';

export function PixelButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={clsx(
        'pixel-btn relative cursor-pointer border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold tracking-[0.01em] text-black transition hover:-translate-y-0.5 hover:border-blue-600 hover:bg-blue-50 hover:shadow-[0_8px_16px_rgba(37,99,235,0.18)] disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
      {...props}
    />
  );
}
