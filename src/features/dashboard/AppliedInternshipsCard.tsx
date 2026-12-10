import { Link } from 'react-router-dom';
import { FaBriefcase } from 'react-icons/fa6';
import { FiArrowRight } from 'react-icons/fi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { Application } from '../../types/application';
import { CompanyLogo } from '../internships/CompanyLogo';

interface AppliedInternshipsCardProps {
  applications: Application[];
}

const PREVIEW_COUNT = 3;

/** Compartiment cliquable : mène à la liste des stages auxquels l'étudiant a postulé. */
export function AppliedInternshipsCard({ applications }: AppliedInternshipsCardProps) {
  const total = applications.length;
  const latest = [...applications]
    .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt))
    .slice(0, PREVIEW_COUNT);
  const hasApplications = total > 0;

  return (
    <Link
      to={hasApplications ? '/applications' : '/internships'}
      className="group block min-w-0 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:border-slate-300 hover:shadow-sm focus-visible:outline-2 dark:border-neutral-800 dark:bg-neutral-950 dark:hover:border-neutral-700"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400">
          <FaBriefcase className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">Stages postulés</h2>
          <p className="text-xs text-slate-600 dark:text-neutral-400">
            {hasApplications
              ? 'Consultez les offres auxquelles vous avez candidaté'
              : 'Vous n’avez pas encore postulé à un stage'}
          </p>
        </div>
        {hasApplications && (
          <span
            aria-label={`${total} candidature${total > 1 ? 's' : ''}`}
            className="flex h-8 min-w-8 items-center justify-center rounded-full bg-slate-900 px-2.5 text-sm font-bold text-white dark:bg-white dark:text-black"
          >
            {total}
          </span>
        )}
      </div>

      {hasApplications && (
        <ul className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-100 dark:divide-neutral-800 dark:border-neutral-800">
          {latest.map((application) => (
            <li key={application.id} className="flex items-center gap-3 px-3 py-2.5">
              <CompanyLogo
                company={application.company}
                src={application.logoUrl}
                className="h-9 w-9 rounded-md text-[9px]"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-bold text-slate-900 dark:text-white">
                  {application.position}
                </span>
                <span className="block truncate text-xs text-slate-500 dark:text-neutral-400">
                  {application.company}
                </span>
              </span>
              <StatusBadge status={application.status} />
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
        {hasApplications
          ? total > PREVIEW_COUNT
            ? `Voir les ${total} candidatures`
            : 'Voir mes candidatures'
          : 'Découvrir les offres de stage'}
        <FiArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
      </p>
    </Link>
  );
}
