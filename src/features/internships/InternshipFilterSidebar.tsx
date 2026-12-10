import { FiChevronDown, FiRefreshCw } from 'react-icons/fi';
import type { InternshipFilters } from '../../types/internship';
import { CITIES, DURATION_RANGES, TYPES } from './filterOptions';

interface InternshipFilterSidebarProps {
  filters: InternshipFilters;
  onChange: (next: InternshipFilters) => void;
  onReset: () => void;
}

const LEGEND_CLASSES = 'mb-3 text-sm font-bold text-slate-900 dark:text-white';
const CHECK_LABEL_CLASSES =
  'flex cursor-pointer items-center gap-2.5 text-xs text-slate-700 dark:text-neutral-300';
const CHECKBOX_CLASSES = 'h-4 w-4 cursor-pointer accent-neutral-900 dark:accent-white';

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function InternshipFilterSidebar({
  filters,
  onChange,
  onReset,
}: InternshipFilterSidebarProps) {
  return (
    <aside className="space-y-5 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950">
      <fieldset>
        <legend className={LEGEND_CLASSES}>Type de stage</legend>
        <div className="space-y-3">
          {TYPES.map((type) => (
            <label key={type} className={CHECK_LABEL_CLASSES}>
              <input
                type="checkbox"
                checked={filters.types.includes(type)}
                onChange={() => onChange({ ...filters, types: toggle(filters.types, type) })}
                className={CHECKBOX_CLASSES}
              />
              <span>{type}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="filter-city" className={`block ${LEGEND_CLASSES}`}>
          Ville
        </label>
        <div className="relative">
          <select
            id="filter-city"
            value={filters.city}
            onChange={(e) => onChange({ ...filters, city: e.target.value })}
            className="w-full cursor-pointer appearance-none rounded-lg border border-slate-200 bg-slate-50 py-2 pr-8 pl-3 text-xs text-slate-900 focus:border-slate-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
          >
            <option value="">Toutes les villes</option>
            {CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          <FiChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
        </div>
      </div>

      <fieldset>
        <legend className={LEGEND_CLASSES}>Durée</legend>
        <div className="space-y-3">
          {DURATION_RANGES.map((range) => (
            <label key={range.value} className={CHECK_LABEL_CLASSES}>
              <input
                type="checkbox"
                checked={filters.durations.includes(range.value)}
                onChange={() =>
                  onChange({ ...filters, durations: toggle(filters.durations, range.value) })
                }
                className={CHECKBOX_CLASSES}
              />
              <span>{range.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <button
        type="button"
        onClick={onReset}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-neutral-900 px-2 py-2.5 text-xs font-semibold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
      >
        <FiRefreshCw className="h-3.5 w-3.5 shrink-0" />
        <span>Réinitialiser les filtres</span>
      </button>
    </aside>
  );
}
