import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiBell,
  FiChevronDown,
  FiLogOut,
  FiMenu,
  FiMoon,
  FiSettings,
  FiSun,
  FiUser,
} from 'react-icons/fi';
import { useAuth } from '../../hooks/useAuth';
import { safeImageUrl } from '../../services/axiosClient';
import { useTheme } from '../../hooks/useTheme';
import { Skeleton } from '../ui/Skeleton';

interface TopNavbarProps {
  onOpenMobileMenu: () => void;
  unreadNotificationsCount?: number;
}

export function TopNavbar({
  onOpenMobileMenu,
  unreadNotificationsCount = 0,
}: TopNavbarProps) {
  const { student, logout, isProfileLoading } = useAuth();
  const { isDark, setTheme } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const initials = student
    ? `${student.firstName.charAt(0)}${student.lastName.charAt(0)}`.toUpperCase() || 'ET'
    : 'ET';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b border-neutral-200/80 bg-white/95 px-4 backdrop-blur-md dark:border-neutral-800 dark:bg-black/95 sm:gap-3 sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Ouvrir le menu"
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900 lg:hidden"
        >
          <FiMenu className="h-5 w-5" />
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-3">
        {/* Sur mobile : un seul bouton pour changer de thème */}
        <button
          type="button"
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
          aria-label={isDark ? 'Mode clair' : 'Mode sombre'}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 sm:hidden dark:text-neutral-300 dark:hover:bg-neutral-900"
        >
          {isDark ? <FiSun className="h-5 w-5" /> : <FiMoon className="h-5 w-5" />}
        </button>

        {/* Rectangular theme toggle */}
        <div
          role="group"
          aria-label="Sélecteur de thème"
          className="hidden items-center rounded-lg border border-neutral-200 bg-neutral-100 p-0.5 sm:flex dark:border-neutral-800 dark:bg-neutral-900"
        >
          <button
            type="button"
            onClick={() => setTheme('light')}
            aria-label="Mode clair"
            aria-pressed={!isDark}
            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition ${
              !isDark
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <FiSun className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            aria-label="Mode sombre"
            aria-pressed={isDark}
            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition ${
              isDark
                ? 'bg-white text-black shadow-xs'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            <FiMoon className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Notifications bell */}
        <Link
          to="/notifications"
          aria-label="Notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-lg text-neutral-600 transition hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-900"
        >
          <FiBell className="h-5 w-5" />
          {unreadNotificationsCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-md bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-black">
              {unreadNotificationsCount}
            </span>
          )}
        </Link>

        {/* User profile dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex cursor-pointer items-center gap-2 rounded-lg p-1 transition sm:pr-2 hover:bg-neutral-100 dark:hover:bg-neutral-900"
          >
            {isProfileLoading ? (
              <Skeleton className="h-8 w-8 rounded-full" />
            ) : student && safeImageUrl(student.avatarUrl) ? (
              <img
                src={safeImageUrl(student.avatarUrl)}
                alt={student.fullName}
                width={32}
                height={32}
                decoding="async"
                className="h-8 w-8 rounded-full object-cover ring-1 ring-neutral-200 dark:ring-neutral-700"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-xs font-semibold text-white dark:bg-white dark:text-black">
                {initials}
              </div>
            )}
            <FiChevronDown className="hidden h-3.5 w-3.5 text-neutral-500 sm:block" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg dark:border-neutral-800 dark:bg-neutral-950">
              <div className="border-b border-neutral-100 px-3 py-2 dark:border-neutral-800">
                <p className="truncate text-sm font-semibold text-neutral-900 dark:text-white">
                  {student?.fullName || 'Étudiant'}
                </p>
                <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                  {student?.email ?? ''}
                </p>
              </div>
              <Link
                to="/portfolio"
                onClick={() => setMenuOpen(false)}
                className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-900"
              >
                <FiUser className="h-4 w-4" />
                <span>Mon portfolio</span>
              </Link>
              <Link
                to="/settings"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-900"
              >
                <FiSettings className="h-4 w-4" />
                <span>Paramètres</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <FiLogOut className="h-4 w-4" />
                <span>Déconnexion</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
