import { Link } from 'react-router-dom';
import { FiArrowRight, FiFileText, FiFolder, FiPlus } from 'react-icons/fi';
import { safeImageUrl } from '../../services/axiosClient';
import type { PortfolioProject } from '../../types/project';

interface DashboardProjectsPreviewProps {
  projects: PortfolioProject[];
}

const DEFAULT_CATEGORY_IMAGES: Record<string, string> = {
  Web: '/project-web.jpg',
  Mobile: '/project-mobile.jpg',
  Data: '/project-data.jpg',
};

export function DashboardProjectsPreview({ projects }: DashboardProjectsPreviewProps) {
  const preview = projects.slice(0, 3);

  return (
    <section className="@container flex min-w-0 flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2.5 text-[15px] leading-tight font-bold text-slate-900 dark:text-white">
            <FiFolder className="h-4.5 w-4.5 shrink-0" />
            <span>Mon portfolio et mes travaux</span>
          </h2>
          <Link
            to="/portfolio?new=1"
            className="inline-flex shrink-0 items-center gap-3 rounded-lg bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            <span>Ajouter un projet</span>
            <FiPlus className="h-3.5 w-3.5" />
          </Link>
        </div>

        {preview.length === 0 && (
          <p className="py-10 text-center text-xs text-neutral-500 dark:text-neutral-400">
            Aucun projet pour le moment.
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 @sm:grid-cols-3">
          {preview.map((project) => (
            <article
              key={project.id}
              className="flex min-w-0 overflow-hidden @sm:flex-col @sm:justify-between rounded-lg border border-neutral-200/80 bg-white dark:border-neutral-800 dark:bg-neutral-900/50"
            >
              <img
                src={
                  safeImageUrl(project.imageUrl) ??
                  DEFAULT_CATEGORY_IMAGES[project.category] ??
                  '/project-web.jpg'
                }
                alt={project.title}
                width={420}
                height={96}
                loading="lazy"
                decoding="async"
                className="h-auto w-24 shrink-0 @sm:h-24 @sm:w-full bg-slate-200 object-cover dark:bg-neutral-800"
              />
              <div className="min-w-0 p-2">
                <h3 className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {project.title}
                </h3>
                <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-neutral-400">
                  {project.shortDescription}
                </p>
                <Link
                  to="/portfolio"
                  className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 hover:underline dark:text-neutral-300"
                >
                  <span>Voir le projet</span>
                  <FiArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>

      <Link
        to="/portfolio#documents"
        className="mt-3 flex items-center justify-center gap-2.5 rounded-lg bg-slate-100 py-3 text-xs font-medium text-slate-700 transition hover:bg-slate-200/70 dark:bg-neutral-900/70 dark:text-neutral-200 dark:hover:bg-neutral-900"
      >
        <FiFileText className="h-4 w-4" />
        <span>Ajouter un document (CV, attestation...)</span>
      </Link>
    </section>
  );
}
