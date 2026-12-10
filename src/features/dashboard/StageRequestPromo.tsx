import { Link } from 'react-router-dom';
import { FiArrowRight, FiFileText } from 'react-icons/fi';

export function StageRequestPromo() {
  return (
    <section className="@container flex flex-col items-start justify-between gap-4 rounded-xl border border-orange-200/80 bg-orange-50/90 p-3.5 @md:flex-row @md:items-center dark:border-orange-900/50 dark:bg-orange-950/30">
      <div className="flex items-center gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-500 dark:bg-orange-900/50 dark:text-orange-300">
          <FiFileText className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Générer une demande de stage (PDF)
          </h3>
          <p className="text-xs text-slate-600 dark:text-neutral-300">
            Créez automatiquement votre lettre de demande de stage.
          </p>
        </div>
      </div>

      <Link
        to="/stage-request"
        className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-orange-600 dark:hover:bg-orange-500"
      >
        <span>Générer maintenant</span>
        <FiArrowRight className="h-3.5 w-3.5" />
      </Link>
    </section>
  );
}
