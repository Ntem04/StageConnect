import { Spinner } from './Spinner';

interface LoadingOverlayProps {
  visible: boolean;
  message?: string;
  fullScreen?: boolean;
}

export function LoadingOverlay({
  visible,
  message = 'Chargement en cours...',
  fullScreen = false,
}: LoadingOverlayProps) {
  if (!visible) return null;

  return (
    <div
      className={`${
        fullScreen ? 'fixed inset-0 z-50' : 'absolute inset-0 z-20 rounded-2xl'
      } flex flex-col items-center justify-center gap-3 bg-white/80 backdrop-blur-xs dark:bg-black/85`}
    >
      <Spinner size="lg" className="text-neutral-900 dark:text-white" />
      {message && (
        <p className="text-sm font-medium text-neutral-600 dark:text-neutral-300">{message}</p>
      )}
    </div>
  );
}
