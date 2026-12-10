import type { ApplicationStats, ApplicationStatus } from '../../types/application';

export type ApplicationFilterValue = 'Toutes' | ApplicationStatus;

interface ApplicationFilterTabsProps {
  activeTab: ApplicationFilterValue;
  onChange: (tab: ApplicationFilterValue) => void;
  stats: ApplicationStats;
  loading?: boolean;
}

const TABS: {
  value: ApplicationFilterValue;
  label: string;
  statKey: keyof ApplicationStats;
}[] = [
  { value: 'Toutes', label: 'Toutes', statKey: 'total' },
  { value: 'En attente', label: 'En attente', statKey: 'pending' },
  { value: 'En entretien', label: 'En entretien', statKey: 'interview' },
  { value: 'Acceptée', label: 'Acceptées', statKey: 'accepted' },
  { value: 'Refusée', label: 'Refusées', statKey: 'rejected' },
];

export function ApplicationFilterTabs({
  activeTab,
  onChange,
  stats,
  loading = false,
}: ApplicationFilterTabsProps) {
  return (
    <div className="-mx-1 flex max-w-full gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
      {TABS.map((tab) => {
        const active = activeTab === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            aria-pressed={active}
            className={`shrink-0 cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
              active
                ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black'
                : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-900'
            }`}
          >
            {tab.label}
            {!loading && ` (${stats[tab.statKey]})`}
          </button>
        );
      })}
    </div>
  );
}
