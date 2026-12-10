import { FiBell, FiCalendar, FiCheck, FiClock } from 'react-icons/fi';
import type { StudentNotification } from '../../types/notification';

const plural = (count: number) => `${count} notification${count > 1 ? 's' : ''}`;

const NEUTRAL = 'bg-neutral-100 text-neutral-800 dark:bg-neutral-900 dark:text-neutral-200';
const ORANGE = 'bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-400';

export function NotificationSummaryBar({ notifications }: { notifications: StudentNotification[] }) {
  const today = notifications.filter((n) => n.period === "Aujourd'hui").length;
  const week = today + notifications.filter((n) => n.period === 'Cette semaine').length;

  const cards = [
    {
      icon: FiBell,
      title: notifications.filter((n) => !n.read).length,
      label: 'Non lues',
      tone: ORANGE,
      highlight: true,
    },
    { icon: FiCheck, title: notifications.length, label: 'Au total', tone: NEUTRAL },
    { icon: FiCalendar, title: "Aujourd'hui", label: plural(today), tone: NEUTRAL },
    { icon: FiClock, title: 'Cette semaine', label: plural(week), tone: ORANGE },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 @2xl:gap-3 @4xl:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.label + card.title}
          className={`flex min-w-0 items-center gap-3 rounded-xl border bg-white p-3 @2xl:gap-4 @2xl:p-4 shadow-xs dark:bg-neutral-950 ${
            card.highlight
              ? 'border-neutral-200/80 border-b-[3px] border-b-orange-500 dark:border-neutral-800 dark:border-b-orange-500'
              : 'border-neutral-200/80 dark:border-neutral-800'
          }`}
        >
          <span className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-full @sm:flex @2xl:h-14 @2xl:w-14 ${card.tone}`}>
            <card.icon className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p
              className={`font-extrabold text-neutral-900 dark:text-white ${
                typeof card.title === 'number' ? 'text-2xl' : 'text-sm @2xl:text-lg'
              }`}
            >
              {card.title}
            </p>
            <p className="text-xs text-neutral-500 @2xl:text-sm dark:text-neutral-400">{card.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
