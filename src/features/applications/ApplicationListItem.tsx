import { FiCalendar, FiChevronRight, FiClock } from 'react-icons/fi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { Application } from '../../types/application';
import { CompanyLogo } from '../internships/CompanyLogo';
import { formatDate } from './formatDate';

interface ApplicationListItemProps {
  application: Application;
  selected: boolean;
  onSelect: (application: Application) => void;
}

export function ApplicationListItem({
  application,
  selected,
  onSelect,
}: ApplicationListItemProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(application)}
      aria-pressed={selected}
      className={`flex w-full cursor-pointer flex-wrap items-center gap-3 rounded-xl sm:gap-4 border border-l-4 p-3.5 text-left shadow-xs transition ${
        selected
          ? 'border-orange-100 border-l-orange-500 bg-orange-50/70 dark:border-neutral-800 dark:border-l-orange-500 dark:bg-orange-950/20'
          : 'border-neutral-200/80 border-l-transparent bg-white hover:border-neutral-300 hover:border-l-transparent dark:border-neutral-800 dark:border-l-transparent dark:bg-neutral-950'
      }`}
    >
      <CompanyLogo
        company={application.company}
        src={application.logoUrl}
        className="h-12 w-12 self-start rounded-md text-[10px] sm:h-16 sm:w-16 sm:self-center sm:text-xs"
      />

      <span className="min-w-40 flex-1">
        <span className="block text-sm font-bold text-neutral-900 dark:text-white">
          {application.position}
        </span>
        <span className="mt-1 block text-xs text-neutral-500 dark:text-neutral-400">
          {application.company}
          <span aria-hidden="true" className="mx-2">
            •
          </span>
          {application.city}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
          <span className="inline-flex items-center gap-1.5">
            <FiCalendar className="h-3.5 w-3.5" />
            Publié le : {formatDate(application.appliedAt)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FiClock className="h-3.5 w-3.5" />
            {application.duration}
          </span>
        </span>
      </span>

      <span className="ml-auto flex items-center gap-3 sm:gap-4">
        <StatusBadge status={application.status} />
        <span className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold whitespace-nowrap text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white">
          Voir détails
          <FiChevronRight className="h-3.5 w-3.5" />
        </span>
      </span>
    </button>
  );
}
