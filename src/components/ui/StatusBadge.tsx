import type { ApplicationStatus } from '../../types/application';

interface StatusBadgeProps {
  status: ApplicationStatus;
}

const DOT_CLASSES: Record<ApplicationStatus, string> = {
  'En attente': 'bg-orange-500',
  Vue: 'bg-neutral-400',
  'En entretien': 'bg-blue-500',
  Acceptée: 'bg-emerald-500',
  Refusée: 'bg-rose-500',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 rounded-md bg-neutral-100 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[status]}`} />
      {status}
    </span>
  );
}
