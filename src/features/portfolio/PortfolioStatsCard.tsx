import { FaChartSimple, FaStar } from 'react-icons/fa6';
import { FiFileText, FiFolder, FiLink } from 'react-icons/fi';
import type { PortfolioStats } from '../../types/project';

interface PortfolioStatsCardProps {
  stats: PortfolioStats;
}

// Illustration facultative : à placer dans public/illustration-portfolio.png
const ILLUSTRATION_URL = '/illustration-portfolio.png';

const TILES = [
  {
    key: 'projectsCount',
    label: 'Projets',
    icon: FiFolder,
    tile: 'bg-blue-50 dark:bg-blue-950/30',
    color: 'text-blue-600 dark:text-blue-400',
  },
  {
    key: 'documentsCount',
    label: 'Documents',
    icon: FiFileText,
    tile: 'bg-rose-50 dark:bg-rose-950/30',
    color: 'text-orange-600 dark:text-orange-400',
  },
  {
    key: 'skillsCount',
    label: 'Compétences',
    icon: FaStar,
    tile: 'bg-orange-50 dark:bg-orange-950/30',
    color: 'text-orange-500 dark:text-orange-400',
  },
  {
    key: 'linksCount',
    label: 'Liens',
    icon: FiLink,
    tile: 'bg-blue-50 dark:bg-blue-950/30',
    color: 'text-blue-600 dark:text-blue-400',
  },
] as const;

export function PortfolioStatsCard({ stats }: PortfolioStatsCardProps) {
  return (
    <section className="@container rounded-xl border border-neutral-200/80 bg-white p-4 shadow-xs dark:border-neutral-800 dark:bg-neutral-950">
      <h3 className="flex items-center gap-3 text-base font-bold text-neutral-900 dark:text-white">
        <FaChartSimple className="h-4.5 w-4.5" />
        Statistiques de mon portfolio
      </h3>

      <ul className="mt-4 grid grid-cols-2 gap-3 @md:grid-cols-4">
        {TILES.map(({ key, label, icon: Icon, tile, color }) => (
          <li key={key} className={`flex flex-col items-center rounded-lg px-2 py-4 ${tile}`}>
            <Icon className={`h-6 w-6 ${color}`} />
            <span className="mt-2.5 text-xl font-bold text-neutral-900 tabular-nums dark:text-white">
              {stats[key]}
            </span>
            <span className="mt-1 text-xs text-neutral-600 dark:text-neutral-300">{label}</span>
          </li>
        ))}
      </ul>

      <img
        src={ILLUSTRATION_URL}
        alt=""
        loading="lazy"
        onError={(e) => {
          e.currentTarget.hidden = true;
        }}
        className="mt-3 ml-auto h-auto max-h-40 w-auto max-w-full"
      />
    </section>
  );
}
