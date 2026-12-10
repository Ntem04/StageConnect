import type { StudentNotification } from '../../types/notification';
import { getNotificationIcon } from './notificationIcons';

interface NotificationListProps {
  notifications: StudentNotification[];
  selectedId: string | null;
  onSelect: (notification: StudentNotification) => void;
}

export function NotificationList({ notifications, selectedId, onSelect }: NotificationListProps) {
  return (
    <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
      {notifications.map((item) => {
        const selected = selectedId === item.id;
        const Icon = getNotificationIcon(item);

        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onSelect(item)}
              aria-pressed={selected}
              className={`flex w-full cursor-pointer items-center gap-3 border-l-[3px] px-3 py-3.5 @lg:gap-4 @lg:px-4 text-left transition ${
                selected
                  ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30'
                  : 'border-transparent hover:bg-neutral-50 dark:hover:bg-neutral-900/60'
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center self-start rounded-full @lg:h-12 @lg:w-12 @lg:self-center ${
                  selected
                    ? 'bg-orange-100 text-orange-600 dark:bg-orange-950 dark:text-orange-400'
                    : 'bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100'
                }`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-neutral-900 dark:text-white">
                  {item.title}
                </span>
                <span className="mt-0.5 line-clamp-2 block text-sm text-neutral-600 dark:text-neutral-400">
                  {item.message}
                </span>
                <span className="mt-1 block text-xs text-neutral-500 @lg:hidden dark:text-neutral-400">
                  {item.relativeTime}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-3 self-start pt-1 text-xs text-neutral-500 dark:text-neutral-400">
                <span className="hidden @lg:inline">{item.relativeTime}</span>
                <span
                  role="img"
                  aria-label={item.read ? 'Lue' : 'Non lue'}
                  className={`h-3 w-3 rounded-full ${
                    item.read ? 'bg-neutral-300 dark:bg-neutral-700' : 'bg-orange-500'
                  }`}
                />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
