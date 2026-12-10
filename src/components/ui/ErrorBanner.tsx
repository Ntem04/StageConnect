import { useEffect, useRef } from 'react';
import { FiAlertTriangle, FiX } from 'react-icons/fi';

interface ErrorBannerProps {
  message: string | null;
  onClose: () => void;
}

/** Message d'erreur flottant, au-dessus des fenêtres, qui se ferme seul. */
export function ErrorBanner({ message, onClose }: ErrorBannerProps) {
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => closeRef.current(), 8000);
    return () => window.clearTimeout(timer);
  }, [message]);

  if (!message) return null;

  return (
    <div
      role="alert"
      className="fixed inset-x-4 top-4 z-100 mx-auto flex max-w-md items-start gap-3 rounded-xl border border-rose-200 bg-white p-3.5 shadow-lg dark:border-rose-900 dark:bg-neutral-950"
    >
      <FiAlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
      <p className="flex-1 text-sm font-medium text-neutral-900 dark:text-white">{message}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer le message"
        className="cursor-pointer text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
      >
        <FiX className="h-5 w-5" />
      </button>
    </div>
  );
}
