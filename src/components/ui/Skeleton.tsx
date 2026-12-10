/** Bloc gris animé qui tient la place d'un contenu en cours de chargement. */
export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-neutral-200/70 motion-reduce:animate-none dark:bg-neutral-800 ${
        className.includes('rounded') ? '' : 'rounded-md'
      } ${className}`}
    />
  );
}

const CARD_CLASSES =
  'rounded-xl border border-neutral-200/80 bg-white p-4 shadow-xs dark:border-neutral-800 dark:bg-neutral-950';

/** Carte générique : un titre et quelques lignes. */
export function CardSkeleton({ lines = 4, className = '' }: { lines?: number; className?: string }) {
  return (
    <div role="status" aria-label="Chargement" className={`${CARD_CLASSES} ${className}`}>
      <Skeleton className="h-5 w-2/5" />
      <div className="mt-5 space-y-3">
        {Array.from({ length: lines }, (_, i) => (
          <Skeleton key={i} className={`h-4 ${i % 2 === 0 ? 'w-full' : 'w-3/4'}`} />
        ))}
      </div>
    </div>
  );
}

/** Rangée de compteurs. */
export function StatsSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div role="status" aria-label="Chargement" className="grid grid-cols-2 gap-3 @2xl:grid-cols-3 @4xl:grid-cols-5">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`${CARD_CLASSES} flex items-center gap-3.5`}>
          <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-8" />
            <Skeleton className="h-3 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Liste de lignes avec vignette (candidatures, notifications). */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Chargement" className="space-y-2.5">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`${CARD_CLASSES} flex items-center gap-4`}>
          <Skeleton className="h-14 w-14 shrink-0" />
          <div className="flex-1 space-y-2.5">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-8 w-24" />
        </div>
      ))}
    </div>
  );
}

/** Grille de cartes illustrées (offres, projets). */
export function CardGridSkeleton({
  count = 3,
  className = '@xl:grid-cols-2 @4xl:grid-cols-3',
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div role="status" aria-label="Chargement" className={`grid grid-cols-1 gap-3 ${className}`}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={CARD_CLASSES}>
          <Skeleton className="h-28 w-full" />
          <Skeleton className="mt-4 h-4 w-3/4" />
          <Skeleton className="mt-3 h-3 w-full" />
          <Skeleton className="mt-2 h-3 w-2/3" />
          <Skeleton className="mt-5 h-9 w-full" />
        </div>
      ))}
    </div>
  );
}

/** Affiché pendant le téléchargement du code d'une page. */
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Chargement de la page" className="space-y-4">
      <div className="space-y-3">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <CardSkeleton lines={3} />
      <CardGridSkeleton />
    </div>
  );
}
