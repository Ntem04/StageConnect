import { useState } from 'react';
import { FaBell } from 'react-icons/fa6';
import { FiCheck, FiChevronDown, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { EmptyBox } from '../components/ui/EmptyBox';
import { Modal } from '../components/ui/Modal';
import { PageTitle } from '../components/ui/PageTitle';
import { CardSkeleton, ListSkeleton, StatsSkeleton } from '../components/ui/Skeleton';
import { Spinner } from '../components/ui/Spinner';
import { NotificationDetailCard } from '../features/notifications/NotificationDetailCard';
import { NotificationList } from '../features/notifications/NotificationList';
import { NotificationSummaryBar } from '../features/notifications/NotificationSummaryBar';
import { SPLIT_VIEW_QUERY, useMediaQuery } from '../hooks/useMediaQuery';
import { useNotifications } from '../hooks/useNotifications';
import { notificationsApi } from '../services/notificationsApi';
import type { StudentNotification } from '../types/notification';

const PAGE_SIZE = 6;

const FILTERS = [
  { value: 'all', label: 'Toutes les notifications' },
  { value: 'unread', label: 'Non lues' },
  { value: 'application', label: 'Candidatures' },
  { value: 'offer', label: 'Offres' },
  { value: 'profile', label: 'Profil' },
  { value: 'system', label: 'Système' },
] as const;

type FilterValue = (typeof FILTERS)[number]['value'];

function matches(notification: StudentNotification, filter: FilterValue) {
  if (filter === 'all') return true;
  if (filter === 'unread') return !notification.read;
  return notification.category === filter;
}

const PAGER_CLASSES =
  'flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40';
const PAGER_IDLE =
  'border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-200';

export function NotificationsPage() {
  const { notifications, setNotifications, unreadCount, loading } = useNotifications();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterValue>('all');
  const [page, setPage] = useState(1);
  const [markingAll, setMarkingAll] = useState(false);

  const filtered = notifications.filter((n) => matches(n, filter));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const splitView = useMediaQuery(SPLIT_VIEW_QUERY);
  const chosen = notifications.find((n) => n.id === selectedId);
  // Côte à côte : la première par défaut. Écran étroit : feuille ouverte au toucher.
  const selected = chosen ?? (splitView ? (visible[0] ?? null) : null);

  const handleSelect = (item: StudentNotification) => {
    setSelectedId(item.id);
    if (item.read) return;
    setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
    notificationsApi.markAsRead(item.id).catch(() => {
      // Backend indisponible : lecture locale seulement
    });
  };

  const handleMarkAllAsRead = async () => {
    setMarkingAll(true);
    try {
      await notificationsApi.markAllAsRead();
    } catch {
      // Backend indisponible : lecture locale seulement
    } finally {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setMarkingAll(false);
    }
  };

  const goToPage = (next: number) => {
    setPage(next);
    setSelectedId(null);
  };

  return (
    <div className="space-y-5">
      <PageTitle
        icon={<FaBell />}
        title="Notifications"
        description="Restez informé de toutes les actualités concernant votre espace StageConnect."
      />

      {loading ? (
        <>
          <StatsSkeleton count={4} />
          <div className="grid grid-cols-1 gap-5 min-[1200px]:grid-cols-[1.25fr_1fr]">
            <ListSkeleton rows={6} />
            <CardSkeleton lines={8} />
          </div>
        </>
      ) : (
        <>
          <NotificationSummaryBar notifications={notifications} />

          <div className="grid grid-cols-1 gap-5 min-[1200px]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <section className="@container flex min-w-0 flex-col rounded-xl border border-neutral-200/80 bg-white py-3 shadow-xs dark:border-neutral-800 dark:bg-neutral-950">
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3">
                <div className="relative">
                  <select
                    aria-label="Filtrer les notifications"
                    value={filter}
                    onChange={(e) => {
                      setFilter(e.target.value as FilterValue);
                      goToPage(1);
                    }}
                    className="cursor-pointer appearance-none rounded-lg border border-neutral-200 bg-white py-2.5 pr-10 pl-4 text-sm font-medium text-neutral-900 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  >
                    {FILTERS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label} ({notifications.filter((n) => matches(n, option.value)).length})
                      </option>
                    ))}
                  </select>
                  <FiChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-neutral-600" />
                </div>

                <button
                  type="button"
                  onClick={handleMarkAllAsRead}
                  disabled={markingAll || unreadCount === 0}
                  className="flex cursor-pointer items-center gap-2 text-xs font-bold text-neutral-900 hover:underline disabled:cursor-not-allowed disabled:opacity-50 dark:text-white"
                >
                  {markingAll ? <Spinner size="sm" /> : <FiCheck className="h-4 w-4" />}
                  Marquer toutes comme lues
                  <FiChevronRight className="h-4 w-4" />
                </button>
              </div>

              {visible.length === 0 ? (
                <div className="px-4">
                  <EmptyBox
                    title="Aucune notification"
                    description="Vous êtes à jour dans vos alertes de candidatures et d'offres."
                  />
                </div>
              ) : (
                <NotificationList
                  notifications={visible}
                  selectedId={selected?.id ?? null}
                  onSelect={handleSelect}
                />
              )}

              {pageCount > 1 && (
                <nav aria-label="Pagination" className="mt-auto flex justify-center gap-2 pt-4">
                  <button
                    type="button"
                    aria-label="Page précédente"
                    disabled={currentPage === 1}
                    onClick={() => goToPage(currentPage - 1)}
                    className={`${PAGER_CLASSES} ${PAGER_IDLE}`}
                  >
                    <FiChevronLeft className="h-4 w-4" />
                  </button>
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map((number) => (
                    <button
                      key={number}
                      type="button"
                      aria-current={number === currentPage ? 'page' : undefined}
                      onClick={() => goToPage(number)}
                      className={`${PAGER_CLASSES} ${
                        number === currentPage ? 'border-orange-600 bg-orange-600 text-white' : PAGER_IDLE
                      }`}
                    >
                      {number}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-label="Page suivante"
                    disabled={currentPage === pageCount}
                    onClick={() => goToPage(currentPage + 1)}
                    className={`${PAGER_CLASSES} ${PAGER_IDLE}`}
                  >
                    <FiChevronRight className="h-4 w-4" />
                  </button>
                </nav>
              )}
            </section>

            {splitView && <NotificationDetailCard notification={selected} />}
            {!splitView && chosen && (
              <Modal label={chosen.title} onClose={() => setSelectedId(null)}>
                <NotificationDetailCard notification={chosen} onClose={() => setSelectedId(null)} />
              </Modal>
            )}
          </div>
        </>
      )}
    </div>
  );
}
