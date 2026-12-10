import { useEffect, useState } from 'react';
import { FiSearch, FiStar } from 'react-icons/fi';
import { IoStatsChartOutline } from 'react-icons/io5';
import { MdSchool } from 'react-icons/md';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthShell } from '../features/auth/AuthShell';
import { LoginForm } from '../features/auth/LoginForm';
import { useAuth } from '../hooks/useAuth';
import { isNetworkError } from '../services/axiosClient';
import type { LoginCredentials } from '../types/student';

const FEATURES = [
  { icon: FiSearch, lines: ['Découvrez', 'des offres', 'pertinentes'], width: 'lg:w-[calc(147*var(--u))]' },
  {
    icon: IoStatsChartOutline,
    lines: ['Suivez vos', 'candidatures', 'en temps réel'],
    width: 'lg:w-[calc(191*var(--u))] lg:pl-[calc(38*var(--u))]',
  },
  { icon: FiStar, lines: ['Valorisez votre', 'profil professionnel'], width: 'lg:pl-[calc(39*var(--u))]' },
];

// Le serveur renvoie ici avec ?error=… quand la connexion Google n'aboutit pas (Map : aucune clé héritée)
const GOOGLE_ERRORS = new Map([
  ['google_failed', 'La connexion avec Google a échoué. Réessayez ou utilisez votre mot de passe.'],
  ['google_denied', 'Connexion Google annulée.'],
  ['google_unavailable', 'La connexion avec Google n’est pas encore disponible.'],
]);

export function LoginPage() {
  const { login, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(() =>
    GOOGLE_ERRORS.get(new URLSearchParams(window.location.search).get('error') ?? '') ?? null,
  );

  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname);
  }, []);

  const handleLogin = async (credentials: LoginCredentials, remember: boolean) => {
    setError(null);
    try {
      await login(credentials, remember);
      const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      const safeTarget = from && from.startsWith('/') && !from.startsWith('//') ? from : '/';
      void navigate(safeTarget, { replace: true });
    } catch (error) {
      setError(
        isNetworkError(error)
          ? 'Le service est momentanément indisponible. Réessayez plus tard.'
          : 'Identifiants invalides. Veuillez réessayer.',
      );
    }
  };

  return (
    <AuthShell variant="login">
        <div className="hidden text-white lg:contents">
          <div className="absolute top-[calc(50%-113.5*var(--u))] left-[calc(89*var(--u))] hidden text-white lg:block">
            <h1 className="text-[calc(60*var(--u))] tracking-[-0.01em] leading-[calc(55*var(--u))] font-extrabold">
              Votre avenir
              <br />
              commence <span className="text-orange-500">ici</span>
            </h1>
            <p className="mt-[calc(22*var(--u))] w-[calc(410*var(--u))] text-[calc(23*var(--u))] leading-[calc(32*var(--u))]">
              Trouvez, postulez et suivez vos stages en toute simplicité.
            </p>
            <span
              aria-hidden="true"
              className="mt-[calc(20*var(--u))] block h-[calc(3.5*var(--u))] w-[calc(101*var(--u))] bg-orange-500"
            />
          </div>
          <ul className="absolute bottom-[calc(111*var(--u))] left-[calc(93*var(--u))] hidden divide-x divide-white/25 text-white lg:flex">
            {FEATURES.map(({ icon: Icon, lines, width }) => (
              <li key={lines[0]} className={width}>
                <Icon className="h-[calc(31*var(--u))] w-[calc(31*var(--u))] text-orange-500" />
                <p className="mt-[calc(16*var(--u))] text-[calc(17.5*var(--u))] leading-[calc(20.5*var(--u))]">
                  {lines.map((line) => (
                    <span key={line} className="block whitespace-nowrap">
                      {line}
                    </span>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <section className="w-full max-w-md rounded-2xl bg-[#f9f9fb] p-5 shadow-2xl sm:p-9 lg:absolute lg:top-[calc(50%-276.5*var(--u))] lg:right-[calc(52*var(--u))] lg:w-[calc(533*var(--u))] lg:max-h-[calc(50%+270*var(--u))] lg:max-w-none lg:overflow-y-auto lg:rounded-[calc(16*var(--u))] lg:px-[calc(37*var(--u))] lg:pt-[calc(27*var(--u))] lg:pb-[calc(30*var(--u))] dark:border dark:border-neutral-800 dark:bg-neutral-950">
          <div className="mb-6 text-center lg:mb-[calc(30*var(--u))]">
            <MdSchool className="mx-auto h-16 w-16 text-neutral-900 lg:h-[calc(78*var(--u))] lg:w-[calc(78*var(--u))] dark:text-white" />
            <h2 className="mt-1 text-2xl font-extrabold text-neutral-900 sm:text-3xl lg:mt-[calc(2*var(--u))] lg:text-[calc(40*var(--u))] lg:leading-[calc(44*var(--u))] dark:text-white">
              Connexion étudiant
            </h2>
            <p className="mt-1 text-sm text-neutral-500 sm:text-base lg:mt-[calc(9*var(--u))] lg:text-[calc(19*var(--u))] lg:leading-[calc(28*var(--u))] dark:text-neutral-400">
              Accédez à votre espace personnel
            </p>
          </div>

          <LoginForm onSubmit={handleLogin} loading={isLoading} error={error} />

          <p className="mt-6 text-center text-sm text-neutral-700 lg:mt-[calc(29*var(--u))] lg:text-[calc(17*var(--u))] lg:leading-[calc(24*var(--u))] dark:text-neutral-300">
            Vous n’avez pas de compte ?{' '}
            <Link
              to="/register"
              className="font-medium text-orange-600 underline underline-offset-2 dark:text-orange-400"
            >
              Inscrivez-vous
            </Link>
          </p>
        </section>
    </AuthShell>
  );
}
