import { EmptyBox } from '../../components/ui/EmptyBox';
import { InternshipCard } from './InternshipCard';
import type { InternshipOffer } from '../../types/internship';

interface InternshipGridProps {
  offers: InternshipOffer[];
  appliedOfferIds: Set<string>;
  applyingOfferId: string | null;
  onViewDetails: (offer: InternshipOffer) => void;
  onApply: (offer: InternshipOffer) => void;
  onResetFilters?: () => void;
  view: 'grid' | 'list';
}

export function InternshipGrid({
  offers,
  appliedOfferIds,
  applyingOfferId,
  onViewDetails,
  onApply,
  onResetFilters,
  view,
}: InternshipGridProps) {
  if (offers.length === 0) {
    return (
      <EmptyBox
        title="Aucune offre ne correspond à votre recherche"
        description="Essayez d'élargir vos filtres ou de modifier les mots-clés."
        action={
          onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="cursor-pointer rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-black"
            >
              Réinitialiser les filtres
            </button>
          )
        }
      />
    );
  }

  return (
    <div
      className={`grid grid-cols-1 gap-2.5 ${view === 'grid' ? '@lg:grid-cols-2 @5xl:grid-cols-3' : ''}`}
    >
      {offers.map((offer) => (
        <InternshipCard
          key={offer.id}
          offer={offer}
          onViewDetails={onViewDetails}
          onApply={onApply}
          applying={applyingOfferId === offer.id}
          alreadyApplied={appliedOfferIds.has(offer.id)}
        />
      ))}
    </div>
  );
}
