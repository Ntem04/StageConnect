import type { FormEvent } from 'react';
import { FiSearch, FiX } from 'react-icons/fi';

// Photo de la bannière : à placer dans public/banniere-stage.jpg
const HERO_IMAGE_URL = '/banniere-stage.jpg';

interface InternshipSearchBannerProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: () => void;
}

export function InternshipSearchBanner({
  query,
  onQueryChange,
  onSubmit,
}: InternshipSearchBannerProps) {
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <section className="relative -mx-4 -mt-4 px-4 pt-7 sm:-mx-6 sm:-mt-6 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 bottom-3 hidden w-3/4 sm:block"
      >
        <img
          src={HERO_IMAGE_URL}
          alt=""
          decoding="async"
          fetchPriority="high"
          onError={(e) => {
            e.currentTarget.hidden = true;
          }}
          className="h-full w-full object-cover object-[center_30%]"
        />
        <div className="absolute inset-0 bg-linear-to-r from-(--bg-page) via-(--bg-page)/30 to-transparent" />
      </div>

      <div className="relative z-10">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          Trouver un stage
        </h1>
        <p className="mt-2 text-base text-slate-700 dark:text-neutral-300">
          Découvrez les opportunités adaptées à votre profil
        </p>

        <form
          onSubmit={handleSubmit}
          role="search"
          className="mt-5 flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white p-2 pl-3 sm:gap-3 sm:pl-5 shadow-md @4xl:mr-60 dark:border-neutral-800 dark:bg-neutral-950"
        >
          <FiSearch className="hidden h-5 w-5 shrink-0 sm:block text-slate-700 dark:text-neutral-300" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Rechercher un stage (mots-clés, entreprise, domaine...)"
            aria-label="Rechercher un stage"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm text-ellipsis text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Effacer la recherche"
              className="cursor-pointer text-slate-400 hover:text-slate-600"
            >
              <FiX className="h-4 w-4" />
            </button>
          )}
          <button
            type="submit"
            className="shrink-0 cursor-pointer rounded-lg bg-neutral-900 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800 sm:px-7 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            <FiSearch aria-hidden="true" className="h-4 w-4 sm:hidden" />
            <span className="sr-only sm:not-sr-only">Rechercher</span>
          </button>
        </form>
      </div>

      <div className="absolute right-6 bottom-0 z-20 hidden w-56 rounded-xl border border-slate-200/80 bg-white p-4 shadow-md @4xl:block dark:border-neutral-800 dark:bg-neutral-950">
        <p className="border-l-4 border-orange-400 pl-3 text-base leading-tight font-bold text-slate-900 dark:text-white">
          Votre avenir commence ici
        </p>
        <p className="mt-2 pl-4 text-xs leading-relaxed text-slate-500 dark:text-neutral-400">
          Trouvez le stage qui propulsera votre carrière.
        </p>
      </div>
    </section>
  );
}
