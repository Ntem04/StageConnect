import { FiCheck, FiClock, FiFileText, FiMessageCircle, FiX } from 'react-icons/fi';
import type { ApplicationStats } from '../../types/application';

interface ApplicationStatsRowProps {
  stats: ApplicationStats;
}

const CARDS = [
  {
    key: 'total',
    label: 'Total des candidatures',
    icon: FiFileText,
    circle: 'text-neutral-900 dark:text-white',
  },
  {
    key: 'pending',
    label: 'En attente',
    icon: FiClock,
    circle: 'bg-orange-100 text-orange-600 dark:bg-orange-950/50 dark:text-orange-400',
  },
  {
    key: 'interview',
    label: 'En entretien',
    icon: FiMessageCircle,
    circle: 'bg-blue-100 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400',
  },
  {
    key: 'accepted',
    label: 'Acceptée',
    icon: FiCheck,
    circle: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
  },
  {
    key: 'rejected',
    label: 'Refusée',
    icon: FiX,
    circle: 'bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
  },
] as const;

export function ApplicationStatsRow({ stats }: ApplicationStatsRowProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 @2xl:grid-cols-6 @4xl:grid-cols-5">
      {CARDS.map(({ key, label, icon: Icon, circle }) => (
        <li
          key={key}
          className="flex min-w-0 items-center gap-3 rounded-xl first:col-span-2 @2xl:col-span-2 @2xl:nth-[n+4]:col-span-3 @4xl:col-span-1! border border-neutral-200/80 bg-white px-4 py-3.5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950"
        >
          <span
            aria-hidden="true"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${circle}`}
          >
            <Icon className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-xl leading-tight font-bold text-neutral-900 tabular-nums dark:text-white">
              {stats[key]}
            </span>
            <span className="block text-xs leading-snug text-neutral-500 dark:text-neutral-400">
              {label}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
