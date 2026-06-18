import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ToastOptions {
  message: string;
  type?: 'success' | 'error' | 'info';
  duration?: number;
}

interface ToastState extends ToastOptions {
  id: number;
}

let toastId = 0;
const listeners: ((toast: ToastState) => void)[] = [];

export function showToast(options: ToastOptions) {
  const toast: ToastState = {
    id: ++toastId,
    type: 'success',
    duration: 3000,
    ...options,
  };
  listeners.forEach((fn) => fn(toast));
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastState[]>([]);

  useEffect(() => {
    const handler = (toast: ToastState) => {
      setToasts((prev) => [...prev, toast]);
    };
    listeners.push(handler);
    return () => {
      const idx = listeners.indexOf(handler);
      if (idx !== -1) listeners.splice(idx, 1);
    };
  }, []);

  const removeToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onClose }: { toast: ToastState; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, toast.duration);
    return () => clearTimeout(timer);
  }, [toast.duration, onClose]);

  const typeStyles: Record<string, string> = {
    success: 'bg-forest-green text-white border-forest-green-400',
    error: 'bg-burnt-sienna text-white border-burnt-sienna-400',
    info: 'bg-warm-brown text-white border-warm-brown-400',
  };

  return (
    <div
      className={cn(
        'pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-lg shadow-warm-lg border animate-slide-in-right',
        typeStyles[toast.type || 'success']
      )}
    >
      {toast.type === 'success' && <Check className="w-5 h-5 shrink-0" />}
      <span className="text-sm font-medium">{toast.message}</span>
      <button
        onClick={onClose}
        className="ml-2 p-0.5 rounded hover:bg-white/20 transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
