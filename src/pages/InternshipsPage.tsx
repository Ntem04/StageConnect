import { useEffect, useMemo, useRef, useState } from 'react';
import { FiGrid, FiMenu } from 'react-icons/fi';
import { useSearchParams } from 'react-router-dom';
import { ActionButton } from '../components/ui/ActionButton';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { Modal } from '../components/ui/Modal';
import { CardGridSkeleton, Skeleton } from '../components/ui/Skeleton';
import { Spinner } from '../components/ui/Spinner';
import { DURATION_RANGES } from '../features/internships/filterOptions';
import { InternshipFilterBar } from '../features/internships/InternshipFilterBar';
import { InternshipFilterSidebar } from '../features/internships/InternshipFilterSidebar';
import { InternshipGrid } from '../features/internships/InternshipGrid';
import { InternshipSearchBanner } from '../features/internships/InternshipSearchBanner';
import { useDebounce } from '../hooks/useDebounce';
import { applicationsApi } from '../services/applicationsApi';
import { DEMO_AUTH_ENABLED } from '../config/security';
import { readCache, writeCache } from '../services/dataCache';
import { internshipsApi } from '../services/internshipsApi';
import type { InternshipFilters, InternshipOffer, InternshipType } from '../types/internship';

const LAST_OFFERS = 'offers:last';

const DEFAULT_FILTERS: InternshipFilters = {
  query: '',
  city: '',
  types: [],
  durations: [],
  category: '',
  sortBy: 'recent',
};

/** Les liens du tableau de bord passent `type=Académique` et `duration=3 mois`. */
function filtersFromUrl(params: URLSearchParams): InternshipFilters {
  const type = params.get('type') as InternshipType | null;
  const months = Number.parseInt(params.get('duration') ?? '', 10);
  const range = DURATION_RANGES.find((r) => r.matches(months));
  return {
    ...DEFAULT_FILTERS,
    query: params.get('q') ?? '',
    city: params.get('city') ?? '',
    types: type ? [type] : [],
    durations: range ? [range.value] : [],
  };
}

export function InternshipsPage() {
  const [searchParams] = useSearchParams();
  const [offers, setOffers] = useState<InternshipOffer[]>(() => readCache<InternshipOffer[]>(LAST_OFFERS) ?? []);
  const [filters, setFilters] = useState<InternshipFilters>(() => filtersFromUrl(searchParams));
  const [panelOpen, setPanelOpen] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const resultsRef = useRef<HTMLElement>(null);
  const [selectedOffer, setSelectedOffer] = useState<InternshipOffer | null>(null);
  const [appliedOfferIds, setAppliedOfferIds] = useState<Set<string>>(new Set());
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const debouncedQuery = useDebounce(filters.query, 300);

  // Skeleton au premier chargement, simple spinner lors des actualisations suivantes
  const requestKey = JSON.stringify({ ...filters, query: debouncedQuery });
  const [loadedKey, setLoadedKey] = useState<string | null>(() => {
    const cached = readCache<InternshipOffer[]>(`offers:${requestKey}`);
    return cached ? requestKey : null;
  });
  const isLoading = loadedKey === null;
  const isRefreshing = !isLoading && loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    const key = JSON.stringify({ ...filters, query: debouncedQuery });
    internshipsApi
      .list({ ...filters, query: debouncedQuery })
      .then((data) => {
        if (active && Array.isArray(data)) {
          writeCache(`offers:${key}`, data);
          writeCache(LAST_OFFERS, data);
          setOffers(data);
        }
      })
      .catch(() => {
        // Backend indisponible : la page affiche son état vide
      })
      .finally(() => {
        if (active) setLoadedKey(key);
      });
    return () => {
      active = false;
    };
  }, [debouncedQuery, filters]);

  const filteredOffers = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const list = offers.filter((offer) => {
      const matchesQuery =
        !q ||
        offer.title.toLowerCase().includes(q) ||
        offer.company.toLowerCase().includes(q) ||
        offer.category.toLowerCase().includes(q);
      const matchesCity = !filters.city || offer.city === filters.city;
      const matchesType = filters.types.length === 0 || filters.types.includes(offer.type);
      const months = Number.parseInt(offer.duration, 10);
      const matchesDuration =
        filters.durations.length === 0 ||
        DURATION_RANGES.some((r) => filters.durations.includes(r.value) && r.matches(months));
      const matchesCategory = !filters.category || offer.category === filters.category;
      return matchesQuery && matchesCity && matchesType && matchesDuration && matchesCategory;
    });

    if (filters.sortBy === 'company') {
      return [...list].sort((a, b) => a.company.localeCompare(b.company));
    }
    if (filters.sortBy === 'duration') {
      return [...list].sort((a, b) => a.duration.localeCompare(b.duration));
    }
    return list;
  }, [offers, debouncedQuery, filters]);

  const handleApply = async (offer: InternshipOffer) => {
    setApplyingId(offer.id);
    setActionError(null);
    try {
      await applicationsApi.create({ internshipId: offer.id });
      setAppliedOfferIds((prev) => new Set(prev).add(offer.id));
    } catch {
      if (DEMO_AUTH_ENABLED) {
        setAppliedOfferIds((prev) => new Set(prev).add(offer.id));
      } else {
        // Jamais de « candidature envoyée » si le serveur ne l'a pas enregistrée
        setActionError('Votre candidature n’a pas pu être envoyée. Réessayez dans un instant.');
      }
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <ErrorBanner message={actionError} onClose={() => setActionError(null)} />
      <InternshipSearchBanner
        query={filters.query}
        onQueryChange={(query) => setFilters((prev) => ({ ...prev, query }))}
        onSubmit={() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' })}
      />

      <InternshipFilterBar
        filters={filters}
        onChange={setFilters}
        panelOpen={panelOpen}
        onTogglePanel={() => setPanelOpen((open) => !open)}
      />

      <div
        className={`grid grid-cols-1 items-start gap-3 ${panelOpen ? '@2xl:grid-cols-[12.5rem_minmax(0,1fr)]' : ''}`}
      >
        {panelOpen && (
          <InternshipFilterSidebar
            filters={filters}
            onChange={setFilters}
            onReset={() => setFilters(DEFAULT_FILTERS)}
          />
        )}

        <section
          ref={resultsRef}
          className="min-w-0 scroll-mt-20 rounded-xl bg-slate-100 p-2.5 dark:bg-neutral-900/50"
        >
          <div className="mb-2.5 flex items-center justify-between gap-3 pl-1">
            <h2
              aria-live="polite"
              className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-white"
            >
              {isLoading ? (
                <Skeleton className="h-4 w-32" />
              ) : (
                <span>
                  {filteredOffers.length} offre{filteredOffers.length > 1 ? 's' : ''} trouvée
                  {filteredOffers.length > 1 ? 's' : ''}
                </span>
              )}
              {isRefreshing && <Spinner size="sm" />}
            </h2>
            <div className="flex gap-1">
              {(
                [
                  { value: 'grid', label: 'Affichage en grille', icon: FiGrid },
                  { value: 'list', label: 'Affichage en liste', icon: FiMenu },
                ] as const
              ).map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setView(value)}
                  aria-label={label}
                  aria-pressed={view === value}
                  className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg transition ${
                    view === value
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-black'
                      : 'bg-white text-slate-600 hover:bg-slate-50 dark:bg-neutral-950 dark:text-neutral-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <CardGridSkeleton count={view === 'grid' ? 6 : 3} className={view === 'grid' ? undefined : ''} />
          ) : (
            <InternshipGrid
              offers={filteredOffers}
              view={view}
              appliedOfferIds={appliedOfferIds}
              applyingOfferId={applyingId}
              onViewDetails={setSelectedOffer}
              onApply={handleApply}
              onResetFilters={() => setFilters(DEFAULT_FILTERS)}
            />
          )}
        </section>
      </div>

      <footer className="-mx-4 -mb-4 flex flex-wrap justify-center gap-y-2 divide-x divide-slate-200 border-t border-slate-200 px-4 py-4 text-xs text-slate-500 sm:-mx-6 sm:-mb-6 sm:justify-end sm:px-6 dark:divide-neutral-800 dark:border-neutral-800 dark:text-neutral-400">
        {['Aide', 'Contact', "Conditions d'utilisation"].map((label) => (
          <span key={label} className="px-3 last:pr-0 sm:px-5">
            {label}
          </span>
        ))}
      </footer>

      {selectedOffer && (
        <Modal label={selectedOffer.title} onClose={() => setSelectedOffer(null)}>
          <div className="rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <span className="inline-block rounded-md bg-neutral-100 px-2.5 py-0.5 text-xs font-semibold text-neutral-800 dark:bg-neutral-900 dark:text-neutral-200">
              {selectedOffer.category}
            </span>
            <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
              {selectedOffer.title}
            </h2>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {selectedOffer.company} · {selectedOffer.city} · {selectedOffer.duration}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {selectedOffer.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {selectedOffer.requirements.map((req) => (
                <span
                  key={req}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {req}
                </span>
              ))}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <ActionButton variant="outline" onClick={() => setSelectedOffer(null)}>
                Fermer
              </ActionButton>
              <ActionButton
                variant="primary"
                disabled={appliedOfferIds.has(selectedOffer.id)}
                onClick={() => {
                  void handleApply(selectedOffer);
                  setSelectedOffer(null);
                }}
              >
                {appliedOfferIds.has(selectedOffer.id) ? 'Déjà postulé' : 'Postuler'}
              </ActionButton>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
