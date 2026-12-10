import { Link } from 'react-router-dom';
import { FaBriefcase, FaBuilding, FaCircleCheck } from 'react-icons/fa6';
import { FiCalendar, FiClock, FiExternalLink, FiX } from 'react-icons/fi';
import { LuLandmark } from 'react-icons/lu';
import type { NotificationCategory, StudentNotification } from '../../types/notification';
import { CATEGORY_LABELS, getNotificationIcon } from './notificationIcons';

const DEFAULT_ROUTES: Record<NotificationCategory, string | undefined> = {
  application: '/applications',
  offer: '/internships',
  profile: '/portfolio',
  system: undefined,
};

const CARD_CLASSES =
  'flex h-full flex-col rounded-xl border border-neutral-200/80 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950';

function formatStartDate(value?: string) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
}

export function NotificationDetailCard({
  notification,
  onClose,
}: {
  notification: StudentNotification | null;
  onClose?: () => void;
}) {
  if (!notification) {
    return (
      <aside className={`${CARD_CLASSES} items-center justify-center text-center text-sm text-neutral-500 dark:text-neutral-400`}>
        Sélectionnez une notification pour afficher ses détails.
      </aside>
    );
  }

  const Icon = getNotificationIcon(notification);
  const { details, highlight } = notification;
  const route = notification.actionRoute ?? DEFAULT_ROUTES[notification.category];
  const rows = [
    { icon: FaBriefcase, label: 'Poste', value: details?.position },
    { icon: FaBuilding, label: 'Entreprise', value: details?.company },
    { icon: FiCalendar, label: 'Date de début', value: formatStartDate(details?.startDate) },
    { icon: FiClock, label: 'Durée', value: details?.duration },
  ].filter((row) => row.value);

  return (
    <aside className={`relative ${CARD_CLASSES}`}>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer les détails"
          className="absolute top-4 right-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-neutral-200 text-neutral-600 dark:border-neutral-700 dark:text-neutral-300"
        >
          <FiX className="h-4 w-4" />
        </button>
      )}
      <span className="inline-flex items-center gap-2 self-start rounded-lg bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-700 dark:bg-orange-950/50 dark:text-orange-400">
        <Icon className="h-3.5 w-3.5" />
        {CATEGORY_LABELS[notification.category]}
      </span>

      <h2 className="mt-3 text-xl font-extrabold sm:text-2xl tracking-tight text-neutral-900 dark:text-white">
        {notification.title}
      </h2>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-500 dark:text-neutral-400">
        <span className="flex items-center gap-2">
          <FiCalendar className="h-4 w-4" />
          {notification.relativeTime}
        </span>
        {notification.company && (
          <span className="flex items-center gap-2 border-l border-neutral-200 pl-3 dark:border-neutral-800">
            <LuLandmark className="h-4 w-4" />
            {notification.company}
          </span>
        )}
      </p>

      {highlight ? (
        <div className="mt-4 flex gap-4 rounded-lg border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/40">
          <FaCircleCheck className="h-11 w-11 shrink-0 text-emerald-600" />
          <div>
            <p className="text-lg font-bold text-neutral-900 dark:text-white">{highlight.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
              {highlight.text}
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
          {notification.message}
        </p>
      )}

      {rows.length > 0 && (
        <>
          <h3 className="mt-6 text-lg font-bold text-neutral-900 dark:text-white">
            {notification.category === 'application' ? 'Détails de la candidature' : 'Détails'}
          </h3>
          <dl className="mt-2 divide-y divide-neutral-100 text-sm dark:divide-neutral-800">
            {rows.map((row) => (
              <div key={row.label} className="flex items-center gap-4 py-2.5">
                <row.icon className="h-4 w-4 shrink-0 text-neutral-900 dark:text-white" />
                <dt className="w-28 shrink-0 text-neutral-500 dark:text-neutral-400">{row.label}</dt>
                <dd className="text-neutral-900 dark:text-white">{row.value}</dd>
              </div>
            ))}
          </dl>
        </>
      )}

      {route && (
        <div className="mt-auto pt-6">
          <Link
            to={route}
            className="flex items-center justify-center gap-3 rounded-lg bg-neutral-900 px-4 py-3 text-sm font-bold text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            <FiExternalLink className="h-4 w-4" />
            {notification.actionLabel ?? 'Voir les détails'}
          </Link>
        </div>
      )}
    </aside>
  );
}
