import type { ReactNode } from 'react';

type ModalProps = {
  open: boolean;
  title: string;
  message?: string;
  children?: ReactNode;
  actions?: ReactNode;
};

export function Modal({ open, title, message, children, actions }: ModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl border border-gray-300 bg-white p-5">
        <h3 className="text-lg font-bold text-black">{title}</h3>
        {message ? <p className="mt-2 text-sm text-gray-700">{message}</p> : null}
        {children}
        {actions ? <div className="mt-4 flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}

