import { Link } from 'react-router-dom';
import { FaBriefcase } from 'react-icons/fa6';
import { FiArrowRight } from 'react-icons/fi';
import type { ApplicationStats } from '../../types/application';

interface DashboardApplicationsBoxProps {
  stats: ApplicationStats;
}

const TILES = [
  {
    key: 'pending',
    label: 'En attente',
    tile: 'bg-orange-50 dark:bg-orange-950/30',
    text: 'text-orange-600 dark:text-orange-400',
    bar: 'bg-orange-400',
  },
  {
    key: 'viewed',
    label: 'Vue',
    tile: 'bg-slate-100/80 dark:bg-neutral-900/60',
    text: 'text-slate-600 dark:text-neutral-300',
    bar: 'bg-slate-300 dark:bg-slate-600',
  },
  {
    key: 'interview',
    label: 'Entretien',
    tile: 'bg-neutral-100 dark:bg-neutral-900',
    text: 'text-neutral-900 dark:text-neutral-200',
    bar: 'bg-neutral-1000',
  },
  {
    key: 'accepted',
    label: 'Acceptée',
    tile: 'bg-emerald-50 dark:bg-emerald-950/30',
    text: 'text-emerald-600 dark:text-emerald-400',
    bar: 'bg-emerald-500',
  },
  {
    key: 'rejected',
    label: 'Refusée',
    tile: 'bg-rose-50 dark:bg-rose-950/30',
    text: 'text-rose-600 dark:text-rose-400',
    bar: 'bg-rose-500',
  },
] as const;

export function DashboardApplicationsBox({ stats }: DashboardApplicationsBoxProps) {
  return (
    <section className="@container rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2.5 text-[15px] font-bold text-slate-900 dark:text-white">
          <FaBriefcase className="h-4 w-4" />
          <span>Mes candidatures</span>
        </h2>
        <Link
          to="/applications"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:underline dark:text-neutral-300"
        >
          <span>Voir tout</span>
          <FiArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <ul className="grid grid-cols-6 gap-2 @md:grid-cols-5">
        {TILES.map((item) => (
          <li
            key={item.key}
            className={`col-span-2 flex flex-col items-center rounded-lg px-2 pt-3 pb-2.5 text-center nth-[n+4]:col-span-3 @md:col-span-1! ${item.tile}`}
          >
            <span className={`text-xs font-medium whitespace-nowrap ${item.text}`}>
              {item.label}
            </span>
            <span className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
              {stats[item.key]}
            </span>
            <span aria-hidden="true" className={`mt-1.5 h-0.5 w-full rounded-full ${item.bar}`} />
          </li>
        ))}
      </ul>
    </section>
  );
}
