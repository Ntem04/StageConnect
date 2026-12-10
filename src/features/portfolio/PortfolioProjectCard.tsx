import { useState } from 'react';
import {
  FiCalendar,
  FiCode,
  FiEdit2,
  FiEye,
  FiMoreVertical,
} from 'react-icons/fi';
import { isSafeHttpUrl, safeImageUrl } from '../../services/axiosClient';
import type { PortfolioProject } from '../../types/project';

interface PortfolioProjectCardProps {
  project: PortfolioProject;
  view: 'grid' | 'list';
  onView: (project: PortfolioProject) => void;
  onEdit: (project: PortfolioProject) => void;
  onDelete: (project: PortfolioProject) => void;
}

const MENU_ITEM_CLASSES =
  'block w-full cursor-pointer rounded-md px-3 py-2 text-left text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800';
const MONTH_FORMATTER = new Intl.DateTimeFormat('fr-FR', { month: 'short', year: 'numeric' });

function formatMonth(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const label = MONTH_FORMATTER.format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

const DEFAULT_CATEGORY_IMAGES: Record<string, string> = {
  Web: '/project-web.jpg',
  Mobile: '/project-mobile.jpg',
  Data: '/project-data.jpg',
};

export function PortfolioProjectCard({
  project,
  view,
  onView,
  onEdit,
  onDelete,
}: PortfolioProjectCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isList = view === 'list';
  const externalLinks = [
    { label: 'Code source', url: project.repoUrl },
    { label: 'Démonstration', url: project.demoUrl },
  ].filter((link): link is { label: string; url: string } =>
    Boolean(link.url && isSafeHttpUrl(link.url)),
  );

  return (
    <article
      className={`flex flex-col rounded-xl border border-neutral-200/80 bg-white shadow-xs dark:border-neutral-800 dark:bg-neutral-950 ${
        isList ? 'sm:flex-row' : ''
      }`}
    >
      <div
        className={`relative h-36 shrink-0 overflow-hidden bg-neutral-100 dark:bg-neutral-900 ${
          isList ? 'rounded-t-xl sm:h-auto sm:w-56 sm:rounded-l-xl sm:rounded-tr-none' : 'rounded-t-xl'
        }`}
      >
        <img
          src={
            safeImageUrl(project.imageUrl) ??
            DEFAULT_CATEGORY_IMAGES[project.category] ??
            '/project-web.jpg'
          }
          alt={project.title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
        <span className="absolute top-3 left-3 rounded-md bg-neutral-800/90 px-3.5 py-1.5 text-xs font-semibold text-white">
          {project.category}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between p-3">
        <div>
          <h4 className="text-sm font-bold text-neutral-900 dark:text-white">{project.title}</h4>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
            {project.shortDescription}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-neutral-600 dark:text-neutral-300">
            {project.technologies.length > 0 && (
              <span className="inline-flex items-center gap-2">
                <FiCode className="h-3.5 w-3.5 shrink-0" />
                {project.technologies.slice(0, 3).join(' • ')}
              </span>
            )}
            <span className="inline-flex items-center gap-2">
              <FiCalendar className="h-3.5 w-3.5 shrink-0" />
              {formatMonth(project.createdAt)}
            </span>
          </div>
        </div>

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => onView(project)}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-200 px-2 py-2.5 text-xs font-semibold whitespace-nowrap text-neutral-900 hover:bg-neutral-50 dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-900"
          >
            <FiEye className="h-3.5 w-3.5" />
            Voir le projet
          </button>
          <button
            type="button"
            onClick={() => onEdit(project)}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-neutral-900 px-2 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            <FiEdit2 className="h-3.5 w-3.5" />
            Modifier
          </button>

          <div
            className="relative"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setMenuOpen(false);
            }}
          >
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Plus d'actions"
              aria-expanded={menuOpen}
              className="flex h-full w-9 cursor-pointer items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900"
            >
              <FiMoreVertical className="h-4 w-4" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 bottom-full z-10 mb-1 w-40 rounded-lg border border-neutral-200 bg-white p-1 shadow-lg dark:border-neutral-800 dark:bg-neutral-900">
                {externalLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${MENU_ITEM_CLASSES} text-neutral-800 dark:text-neutral-200`}
                  >
                    {link.label}
                  </a>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(project);
                  }}
                  className={`${MENU_ITEM_CLASSES} text-rose-600 dark:text-rose-400`}
                >
                  Supprimer
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
