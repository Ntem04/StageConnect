import type { ReactNode } from 'react';
import { FiChevronDown, FiSliders } from 'react-icons/fi';
import type {
  DurationRange,
  InternshipFilters,
  InternshipType,
} from '../../types/internship';
import { CATEGORIES, CITIES, DURATION_RANGES, TYPES } from './filterOptions';

interface InternshipFilterBarProps {
  filters: InternshipFilters;
  onChange: (next: InternshipFilters) => void;
  panelOpen: boolean;
  onTogglePanel: () => void;
}

const PILL_CLASSES =
  'w-full min-w-0 cursor-pointer appearance-none truncate rounded-full @2xl:w-auto border border-slate-200 bg-slate-100 py-2 pr-9 pl-4 text-xs font-medium text-slate-700 focus:border-slate-400 focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200';

/** Valeur interne affichée quand plusieurs cases sont cochées dans le panneau. */
const MANY = '__many__';

function PillSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="relative flex items-center">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={PILL_CLASSES}
      >
        {children}
      </select>
      <FiChevronDown className="pointer-events-none absolute right-3.5 h-3.5 w-3.5 text-slate-500" />
    </div>
  );
}

export function InternshipFilterBar({
  filters,
  onChange,
  panelOpen,
  onTogglePanel,
}: InternshipFilterBarProps) {
  const { types, durations } = filters;

  return (
    <div className="grid grid-cols-2 gap-2 @2xl:flex @2xl:flex-wrap @2xl:items-center @2xl:gap-3">
      <button
        type="button"
        onClick={onTogglePanel}
        aria-expanded={panelOpen}
        className={`${PILL_CLASSES} inline-flex items-center justify-center gap-2.5 pr-4`}
      >
        <FiSliders className="h-3.5 w-3.5" />
        <span>Filtres avancés</span>
        <FiChevronDown className={`h-3.5 w-3.5 transition ${panelOpen ? 'rotate-180' : ''}`} />
      </button>

      <PillSelect
        label="Ville"
        value={filters.city}
        onChange={(city) => onChange({ ...filters, city })}
      >
        <option value="">Ville : Toutes</option>
        {CITIES.map((city) => (
          <option key={city} value={city}>
            Ville : {city}
          </option>
        ))}
      </PillSelect>

      <PillSelect
        label="Type de stage"
        value={types.length > 1 ? MANY : (types[0] ?? '')}
        onChange={(v) => onChange({ ...filters, types: v ? [v as InternshipType] : [] })}
      >
        <option value="">Type : Tous</option>
        {types.length > 1 && <option value={MANY}>Type : Plusieurs</option>}
        {TYPES.map((type) => (
          <option key={type} value={type}>
            Type : {type}
          </option>
        ))}
      </PillSelect>

      <PillSelect
        label="Durée"
        value={durations.length > 1 ? MANY : (durations[0] ?? '')}
        onChange={(v) => onChange({ ...filters, durations: v ? [v as DurationRange] : [] })}
      >
        <option value="">Durée : Tous</option>
        {durations.length > 1 && <option value={MANY}>Durée : Plusieurs</option>}
        {DURATION_RANGES.map((range) => (
          <option key={range.value} value={range.value}>
            Durée : {range.label}
          </option>
        ))}
      </PillSelect>

      <PillSelect
        label="Catégorie"
        value={filters.category}
        onChange={(category) => onChange({ ...filters, category })}
      >
        <option value="">Catégorie : Toutes</option>
        {CATEGORIES.map((category) => (
          <option key={category} value={category}>
            Catégorie : {category}
          </option>
        ))}
      </PillSelect>

      <div className="@2xl:ml-auto">
        <PillSelect
          label="Trier par"
          value={filters.sortBy}
          onChange={(v) => onChange({ ...filters, sortBy: v as InternshipFilters['sortBy'] })}
        >
          <option value="recent">Trier par : Plus récent</option>
          <option value="company">Trier par : Entreprise</option>
          <option value="duration">Trier par : Durée</option>
        </PillSelect>
      </div>
    </div>
  );
}
