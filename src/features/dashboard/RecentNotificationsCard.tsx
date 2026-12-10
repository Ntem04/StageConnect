import { Link } from 'react-router-dom';
import { FiArrowRight, FiBell, FiCheckCircle, FiEye } from 'react-icons/fi';
import type { StudentNotification } from '../../types/notification';

interface RecentNotificationsCardProps {
  notifications: StudentNotification[];
}

export function RecentNotificationsCard({ notifications }: RecentNotificationsCardProps) {
  const recent = notifications.slice(0, 3);

  return (
    <section className="rounded-xl border border-neutral-200/90 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-white">
          <FiBell className="h-4 w-4 text-orange-500" />
          <span>Notifications récentes</span>
        </h2>
        <Link
          to="/notifications"
          className="inline-flex items-center gap-1 text-xs font-medium text-neutral-800 hover:underline dark:text-neutral-200"
        >
          <span>Voir toutes</span>
          <FiArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {recent.length === 0 && (
        <p className="py-3 text-center text-xs text-neutral-500 dark:text-neutral-400">
          Aucune notification pour le moment.
        </p>
      )}

      <ul className="divide-ydivide-neutral-100 dark:divide-neutral-800">
        {recent.map((notif) => {
          const isPositive = notif.title.toLowerCase().includes('acceptée');
          return (
            <li key={notif.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
              <div className="flex min-w-0 items-center gap-2.5">
                {isPositive ? (
                  <FiCheckCircle className="h-4.5 w-4.5 shrink-0 text-emerald-500" />
                ) : (
                  <FiEye className="h-4.5 w-4.5 shrink-0 text-neutral-700 dark:text-neutral-300" />
                )}
                <p className="truncate text-xs text-neutral-700 dark:text-neutral-200">
                  {notif.message}
                </p>
              </div>
              <span className="shrink-0 text-[11px] text-neutral-400 dark:text-neutral-500">
                {notif.relativeTime}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
