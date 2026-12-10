import { NavLink, useNavigate } from 'react-router-dom';
import { FaGraduationCap } from 'react-icons/fa6';
import {
  FiArrowRight,
  FiBell,
  FiBriefcase,
  FiChevronLeft,
  FiChevronRight,
  FiFileText,
  FiGrid,
  FiHome,
  FiSearch,
  FiSettings,
  FiX,
} from 'react-icons/fi';

const CURRENT_YEAR = new Date().getFullYear();

interface SidebarNavProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  unreadNotificationsCount?: number;
}

const NAV_ITEMS = [
  { to: '/', label: 'Tableau de bord', icon: FiHome, end: true },
  { to: '/internships', label: 'Trouver un stage', icon: FiSearch },
  { to: '/applications', label: 'Mes candidatures', icon: FiBriefcase },
  { to: '/portfolio', label: 'Mon portfolio', icon: FiGrid },
  { to: '/stage-request', label: 'Demande de stage', icon: FiFileText },
  { to: '/notifications', label: 'Notifications', icon: FiBell, hasBadge: true },
  { to: '/settings', label: 'Paramètres', icon: FiSettings },
];

export function SidebarNav({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  unreadNotificationsCount = 0,
}: SidebarNavProps) {
  const navigate = useNavigate();

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex shrink-0 flex-col overflow-y-auto border-r border-neutral-800 bg-gradient-to-b from-black via-neutral-950 to-neutral-900 text-neutral-200 transition-all duration-200 dark:from-neutral-800 dark:via-neutral-900 dark:to-black lg:sticky lg:top-0 lg:h-screen lg:self-start ${
          collapsed ? 'w-20' : 'w-64'
        } ${mobileOpen ? 'visible translate-x-0' : 'invisible -translate-x-full lg:visible lg:translate-x-0'}`}
      >
        <div>
          <div className="flex items-center justify-between px-4 py-5">
            <button
              type="button"
              onClick={() => {
                navigate('/');
                onCloseMobile();
              }}
              className="flex cursor-pointer items-center gap-3 text-left focus:outline-none"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neutral-800 text-white">
                <FaGraduationCap className="h-6 w-6" />
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <div className="truncate text-base font-bold tracking-tight text-white">
                    StageConnect
                  </div>
                  <div className="truncate text-[11px] text-neutral-400">
                    Connecter · Postuler · Réussir
                  </div>
                </div>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Déplier le menu' : 'Réduire le menu'}
              className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-white lg:flex"
            >
              {collapsed ? (
                <FiChevronRight className="h-4 w-4" />
              ) : (
                <FiChevronLeft className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Fermer le menu"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-white lg:hidden"
            >
              <FiX className="h-5 w-5" />
            </button>
          </div>

          <nav aria-label="Navigation principale" className="mt-2 space-y-1 px-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onCloseMobile}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-neutral-800 text-white shadow-xs'
                        : 'text-neutral-300 hover:bg-neutral-800/60 hover:text-white'
                    } ${collapsed ? 'justify-center' : ''}`
                  }
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                  {item.hasBadge && unreadNotificationsCount > 0 && (
                    <span
                      className={`inline-flex items-center justify-center rounded-md bg-rose-500 text-[10px] font-bold text-white ${
                        collapsed
                          ? 'absolute top-1.5 right-2 h-4 min-w-4 px-1'
                          : 'h-5 min-w-5 px-1.5'
                      }`}
                    >
                      {unreadNotificationsCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {!collapsed && (
          <div className="mt-8 px-4 pb-4">
            <div className="rounded-lg border border-neutral-800 bg-neutral-900/90 p-4 text-center">
              <p className="text-sm font-semibold leading-snug text-white">
                Construis ton avenir avec StageConnect
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">
                Des opportunités de stage à portée de main.
              </p>
              <button
                type="button"
                onClick={() => {
                  navigate('/internships');
                  onCloseMobile();
                }}
                className="btn-hover-left mt-3.5 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-neutral-900 transition hover:bg-neutral-200"
              >
                <span>Explorer les offres</span>
                <FiArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {!collapsed && (
          <p className="mt-auto px-4 pt-2 pb-4 text-[10px] text-neutral-400">
            © {CURRENT_YEAR} StageConnect. Tous droits réservés.
          </p>
        )}
      </aside>
    </>
  );
}
