import { FaLocationDot } from 'react-icons/fa6';
import { FiCalendar, FiCheck, FiFileText, FiX } from 'react-icons/fi';
import { LuHourglass } from 'react-icons/lu';
import { ActionButton } from '../../components/ui/ActionButton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { Application, ApplicationStatus } from '../../types/application';
import { CompanyLogo } from '../internships/CompanyLogo';
import { formatDate } from './formatDate';

interface ApplicationTrackingPanelProps {
  application: Application;
  onClose: () => void;
  onDownloadPdf: (application: Application) => void;
  onRequestWithdraw: (application: Application) => void;
  downloading?: boolean;
}

/** Couleur de l'étape en cours, alignée sur le statut de la candidature. */
const CURRENT_STEP_CLASSES: Record<ApplicationStatus, string> = {
  'En attente': 'border-orange-500 after:bg-orange-500',
  Vue: 'border-neutral-500 after:bg-neutral-500',
  'En entretien': 'border-blue-500 after:bg-blue-500',
  Acceptée: 'border-emerald-500 after:bg-emerald-500',
  Refusée: 'border-rose-500 after:bg-rose-500',
};

export function ApplicationTrackingPanel({
  application,
  onClose,
  onDownloadPdf,
  onRequestWithdraw,
  downloading = false,
}: ApplicationTrackingPanelProps) {
  const details = [
    { icon: FiCalendar, label: 'Date de candidature', value: formatDate(application.appliedAt) },
    { icon: LuHourglass, label: 'Durée', value: application.duration },
    { icon: FaLocationDot, label: 'Lieu', value: application.city },
  ];

  return (
    <aside className="rounded-xl border border-neutral-200/80 bg-white p-4 shadow-xs dark:border-neutral-800 dark:bg-neutral-950">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-neutral-900 dark:text-white">
          Détails de la candidature
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer les détails"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-neutral-200 text-neutral-600 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-900"
        >
          <FiX className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 flex items-start gap-4">
        <CompanyLogo
          company={application.company}
          src={application.logoUrl}
          className="h-18 w-18 rounded-md text-sm"
        />
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
            {application.position}
          </h3>
          <p className="mt-1 mb-2 text-xs text-neutral-500 dark:text-neutral-400">
            {application.company}
          </p>
          <StatusBadge status={application.status} />
        </div>
      </div>

      <dl className="mt-4 space-y-2.5 border-y border-neutral-100 py-4 text-xs dark:border-neutral-800">
        {details.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-center gap-2.5">
            <Icon className="h-3.5 w-3.5 shrink-0 text-neutral-700 dark:text-neutral-300" />
            <dt className="text-neutral-500 dark:text-neutral-400">{label} :</dt>
            <dd className="text-neutral-900 dark:text-white">{value}</dd>
          </div>
        ))}
      </dl>

      <h3 className="mt-4 mb-3 text-sm font-bold text-neutral-900 dark:text-white">
        Suivi de votre candidature
      </h3>
      <ol>
        {application.steps.map((step, index) => (
          <li key={step.id} className="relative flex gap-3 pb-3 last:pb-0">
            {index < application.steps.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute top-5 bottom-0 left-2 w-px bg-neutral-200 dark:bg-neutral-800"
              />
            )}
            <span
              aria-hidden="true"
              className={`relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                step.current
                  ? `${CURRENT_STEP_CLASSES[application.status]} after:h-1.5 after:w-1.5 after:rounded-full`
                  : step.completed
                    ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black'
                    : 'border-neutral-300 dark:border-neutral-700'
              }`}
            >
              {step.completed && !step.current && <FiCheck className="h-2.5 w-2.5" />}
            </span>
            <div className="min-w-0 text-xs">
              <p className="font-semibold text-neutral-900 dark:text-white">{step.label}</p>
              {step.description && (
                <p className="mt-0.5 text-neutral-500 dark:text-neutral-400">{step.description}</p>
              )}
              {step.date && <p className="text-neutral-500 dark:text-neutral-400">{step.date}</p>}
            </div>
          </li>
        ))}
      </ol>

      {application.notes && (
        <p className="mt-4 rounded-lg bg-neutral-50 p-3 text-xs text-neutral-600 dark:bg-neutral-900/60 dark:text-neutral-300">
          {application.notes}
        </p>
      )}

      <ActionButton
        variant="outline"
        size="sm"
        loading={downloading}
        icon={<FiFileText className="h-3.5 w-3.5" />}
        onClick={() => onDownloadPdf(application)}
        className="mt-5 w-full py-2.5!"
      >
        Télécharger ma candidature (PDF)
      </ActionButton>

      {application.status === 'En attente' && (
        <button
          type="button"
          onClick={() => onRequestWithdraw(application)}
          className="mt-3 w-full cursor-pointer text-xs font-medium text-neutral-500 hover:text-rose-600 hover:underline dark:text-neutral-400"
        >
          Retirer ma candidature
        </button>
      )}
    </aside>
  );
}
