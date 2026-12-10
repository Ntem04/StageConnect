import { FaLocationDot } from 'react-icons/fa6';
import { FiArrowRight, FiClock } from 'react-icons/fi';
import { ActionButton } from '../../components/ui/ActionButton';
import type { InternshipOffer } from '../../types/internship';
import { CompanyLogo } from './CompanyLogo';

interface InternshipCardProps {
  offer: InternshipOffer;
  onViewDetails: (offer: InternshipOffer) => void;
  onApply: (offer: InternshipOffer) => void;
  applying?: boolean;
  alreadyApplied?: boolean;
}

export function InternshipCard({
  offer,
  onViewDetails,
  onApply,
  applying = false,
  alreadyApplied = false,
}: InternshipCardProps) {
  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-slate-300 dark:border-neutral-800 dark:bg-neutral-950 dark:hover:border-neutral-700">
      <div>
        <div className="flex items-start justify-between gap-3">
          <CompanyLogo
            company={offer.company}
            src={offer.logoUrl}
            className="h-18 w-18 rounded-md text-sm"
          />
          <span className="text-xs text-slate-600 dark:text-neutral-400">{offer.type}</span>
        </div>

        <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{offer.title}</h3>

        <ul className="mt-2.5 space-y-2 text-xs text-slate-600 dark:text-neutral-300">
          <li className="flex items-center gap-2">
            <CompanyLogo
              company={offer.company}
              src={offer.logoUrl}
              className="h-3.5 w-3.5 rounded-xs text-[0px]"
            />
            <span>{offer.company}</span>
          </li>
          <li className="flex items-center gap-2">
            <FaLocationDot className="h-3.5 w-3.5 shrink-0 text-slate-900 dark:text-white" />
            <span>{offer.city}</span>
          </li>
          <li className="flex items-center gap-2">
            <FiClock className="h-3.5 w-3.5 shrink-0 text-slate-900 dark:text-white" />
            <span>{offer.duration}</span>
          </li>
        </ul>

        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-neutral-400">
          {offer.description}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-neutral-800">
        <button
          type="button"
          onClick={() => onViewDetails(offer)}
          className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-900 hover:underline dark:text-white"
        >
          <span>Voir les détails</span>
          <FiArrowRight className="h-3.5 w-3.5" />
        </button>
        <ActionButton
          variant="primary"
          size="sm"
          className="px-5! py-2!"
          loading={applying}
          disabled={alreadyApplied}
          onClick={() => onApply(offer)}
        >
          {alreadyApplied ? 'Déjà postulé' : 'Postuler'}
        </ActionButton>
      </div>
    </article>
  );
}
