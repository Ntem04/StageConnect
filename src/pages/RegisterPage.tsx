import { useState } from 'react';
import { MdAccountBalance, MdPerson, MdSchool, MdWork } from 'react-icons/md';
import { LuBell, LuRocket } from 'react-icons/lu';
import { IoStatsChartOutline } from 'react-icons/io5';
import { Link, useNavigate } from 'react-router-dom';
import { AuthShell } from '../features/auth/AuthShell';
import { RegisterForm } from '../features/auth/RegisterForm';
import { useAuth } from '../hooks/useAuth';
import { isNetworkError } from '../services/axiosClient';
import type { RegisterPayload } from '../types/student';

const FEATURES = [
  { icon: LuRocket, lines: ['Trouvez des stages', 'facilement'] },
  { icon: IoStatsChartOutline, lines: ['Valorisez votre profil', 'professionnel'] },
  { icon: LuBell, lines: ['Suivez vos candidatures', 'en temps réel'] },
];

type AccountType = 'student' | 'company' | 'school';

const ACCOUNT_TYPES = [
  { value: 'student', label: 'Étudiant', icon: MdPerson },
  { value: 'company', label: 'Entreprise', icon: MdWork },
  { value: 'school', label: 'Établissement', icon: MdAccountBalance },
] as const;

export function RegisterPage() {
  const { register, isLoading } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [accountType, setAccountType] = useState<AccountType>('student');

  const handleRegister = async (payload: RegisterPayload) => {
    setError(null);
    try {
      await register(payload);
      void navigate('/', { replace: true });
    } catch (error) {
      setError(
        isNetworkError(error)
          ? 'Le service est momentanément indisponible. Réessayez plus tard.'
          : 'Impossible de créer le compte. Vérifiez vos informations puis réessayez.',
      );
    }
  };

  return (
    <AuthShell variant="register">
      <div className="absolute top-[calc(50%-218*var(--u))] left-[calc(65*var(--u))] hidden text-white lg:block">
        <h1 className="font-extrabold tracking-[-0.01em]">
          <span className="block text-[calc(80*var(--u))] leading-[calc(80*var(--u))]">Rejoignez</span>
          <span className="block text-[calc(64*var(--u))] leading-[calc(74*var(--u))]">
            Stage<span className="text-orange-500">Connect</span>
          </span>
        </h1>
        <p className="mt-[calc(18*var(--u))] w-[calc(385*var(--u))] text-[calc(23*var(--u))] leading-[calc(30.5*var(--u))]">
          Créez votre compte et accédez à des opportunités de stage partout au Cameroun.
        </p>
        <span
          aria-hidden="true"
          className="mt-[calc(31*var(--u))] block h-[calc(3.5*var(--u))] w-[calc(129*var(--u))] bg-orange-500"
        />
      </div>

      <ul className="absolute bottom-[calc(140*var(--u))] left-[calc(65*var(--u))] hidden space-y-[calc(7*var(--u))] text-white lg:block">
        {FEATURES.map(({ icon: Icon, lines }) => (
          <li key={lines[0]} className="flex items-center gap-[calc(17*var(--u))]">
            <span className="flex h-[calc(62*var(--u))] w-[calc(64*var(--u))] items-center justify-center rounded-[calc(10*var(--u))] bg-white/12 backdrop-blur-sm">
              <Icon className="h-[calc(34*var(--u))] w-[calc(34*var(--u))]" />
            </span>
            <p className="text-[calc(18.5*var(--u))] leading-[calc(22*var(--u))]">
              {lines[0]}
              <br />
              {lines[1]}
            </p>
          </li>
        ))}
      </ul>

      <section className="w-full max-w-md rounded-2xl bg-[#f9f9fb] p-5 shadow-2xl sm:max-w-xl sm:p-8 lg:absolute lg:top-[calc(50%-389.5*var(--u))] lg:left-[min(calc(965*var(--u)),calc(100%-680*var(--u)))] lg:w-[calc(596*var(--u))] lg:max-h-[calc(50%+383*var(--u))] lg:max-w-none lg:overflow-y-auto lg:rounded-[calc(18*var(--u))] lg:px-[calc(37*var(--u))] lg:pt-[calc(18*var(--u))] lg:pb-[calc(16*var(--u))] dark:border dark:border-neutral-800 dark:bg-neutral-950">
        <div className="text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-neutral-200/80 lg:h-[calc(74*var(--u))] lg:w-[calc(74*var(--u))] dark:bg-neutral-800">
            <MdSchool className="h-9 w-9 text-neutral-900 lg:h-[calc(44*var(--u))] lg:w-[calc(44*var(--u))] dark:text-white" />
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-neutral-900 lg:mt-[calc(4*var(--u))] lg:text-[calc(34*var(--u))] lg:leading-[calc(40*var(--u))] dark:text-white">
            Créer votre compte
          </h2>
          <p className="mt-1 text-sm text-neutral-500 lg:mt-(--u) lg:text-[calc(19.5*var(--u))] lg:leading-[calc(28*var(--u))] dark:text-neutral-400">
            Rejoignez la communauté StageConnect dès aujourd’hui
          </p>
        </div>

        <div className="mt-4 mb-4 flex divide-x divide-neutral-200 border-b border-neutral-200 lg:mt-[calc(18*var(--u))] lg:mb-[calc(16*var(--u))] dark:divide-neutral-800 dark:border-neutral-800">
          {ACCOUNT_TYPES.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => setAccountType(value)}
              aria-pressed={accountType === value}
              className="relative flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 pb-2 sm:flex-row sm:gap-3 lg:h-[calc(52*var(--u))] lg:gap-[calc(17*var(--u))] lg:pb-[calc(6*var(--u))]"
            >
              <Icon
                className={`h-5 w-5 shrink-0 lg:h-[calc(27*var(--u))] lg:w-[calc(27*var(--u))] ${
                  accountType === value ? 'text-orange-500' : 'text-neutral-800 dark:text-neutral-200'
                }`}
              />
              <span
                className={`truncate text-xs lg:text-[max(12px,calc(15.5*var(--u)))] ${
                  accountType === value
                    ? 'font-semibold text-orange-600 dark:text-orange-400'
                    : 'text-neutral-800 dark:text-neutral-200'
                }`}
              >
                {label}
              </span>
              {accountType === value && (
                <span aria-hidden="true" className="absolute inset-x-0 -bottom-px h-0.5 bg-orange-500" />
              )}
            </button>
          ))}
        </div>

        {/* Le formulaire reste monté pour ne pas perdre la saisie en changeant d'onglet */}
        <div hidden={accountType !== 'student'}>
          <RegisterForm onSubmit={handleRegister} loading={isLoading} error={error} />
        </div>
        {accountType !== 'student' && (
          <p
            role="status"
            className="py-10 text-center text-sm text-neutral-600 lg:py-[calc(150*var(--u))] dark:text-neutral-300"
          >
            {accountType === 'company'
              ? 'L’inscription des entreprises n’est pas encore disponible.'
              : 'L’inscription des établissements n’est pas encore disponible.'}
          </p>
        )}

        <p className="mt-5 text-center text-sm text-neutral-700 lg:mt-[calc(16*var(--u))] lg:text-[max(12px,calc(15.5*var(--u)))] lg:leading-[calc(22*var(--u))] dark:text-neutral-300">
          Déjà un compte ?{' '}
          <Link to="/login" className="ml-1 font-medium text-orange-600 underline underline-offset-2 dark:text-orange-400">
            Se connecter
          </Link>
        </p>
      </section>
    </AuthShell>
  );
}
