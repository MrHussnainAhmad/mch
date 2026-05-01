import { clsx } from 'clsx';
import type { PropsWithChildren } from 'react';

export function BlockPanel({ children, className }: PropsWithChildren<{ className?: string }>) {
  return (
    <section
      className={clsx(
        'relative overflow-hidden rounded-xl border border-gray-300 bg-white p-5 shadow-[0_8px_22px_rgba(37,99,235,0.08)] before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-blue-500 before:via-emerald-500 before:to-amber-500',
        className,
      )}
    >
      <div className="relative text-black">{children}</div>
    </section>
  );
}

