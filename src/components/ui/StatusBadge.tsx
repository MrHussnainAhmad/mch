import { clsx } from 'clsx';
import type { ServerStatus } from '@/lib/types';

const styles: Record<ServerStatus, string> = {
  Pending: 'border-amber-300 bg-amber-50 text-amber-800',
  'Payment Received': 'border-blue-300 bg-blue-50 text-blue-800',
  Processing: 'border-blue-300 bg-blue-50 text-blue-800',
  'Creating Server': 'border-blue-300 bg-blue-50 text-blue-800',
  Installing: 'border-blue-300 bg-blue-50 text-blue-800',
  Deploying: 'border-blue-300 bg-blue-50 text-blue-800',
  'Almost Ready': 'border-blue-300 bg-blue-50 text-blue-800',
  ACTIVE: 'border-green-300 bg-green-50 text-green-800',
  Complete: 'border-green-300 bg-green-50 text-green-800',
  Expired: 'border-red-300 bg-red-50 text-red-800',
  Cancelled: 'border-red-300 bg-red-50 text-red-800',
};

export function StatusBadge({ status }: { status: ServerStatus }) {
  return (
    <span className={clsx('inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide', styles[status])}>
      {status}
    </span>
  );
}
