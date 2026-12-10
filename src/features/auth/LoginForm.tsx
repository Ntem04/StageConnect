import { useState, type FormEvent } from 'react';
import { FcGoogle } from 'react-icons/fc';
import { FiArrowRight } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { MdEmail, MdLock, MdVisibility, MdVisibilityOff } from 'react-icons/md';
import { ActionButton } from '../../components/ui/ActionButton';
import { loginSchema } from '../../middleware/authMiddleware';
import { googleStartUrl } from '../../services/axiosClient';
import type { LoginCredentials } from '../../types/student';

interface LoginFormProps {
  onSubmit: (credentials: LoginCredentials, remember: boolean) => Promise<void>;
  loading?: boolean;
  error?: string | null;
}

// Les cotes "lg:" reprennent la maquette (voir --u dans LoginPage)
const INPUT_CLASSES =
  'peer w-full rounded-lg border border-neutral-300 bg-transparent py-3.5 pl-13 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none lg:h-[calc(58*var(--u))] lg:py-0 lg:pl-[calc(61*var(--u))] lg:text-[calc(18*var(--u))] dark:border-neutral-700 dark:text-white dark:focus:border-neutral-400';
const INPUT_ICON_CLASSES =
  'pointer-events-none absolute top-1/2 left-4.5 h-5 w-5 -translate-y-1/2 text-neutral-900 lg:left-[calc(18*var(--u))] lg:h-[calc(25*var(--u))] lg:w-[calc(25*var(--u))] dark:text-neutral-200';
// Indication en deux tons, affichée tant que le champ est vide
const HINT_CLASSES =
  'pointer-events-none absolute top-1/2 right-11 left-13 hidden -translate-y-1/2 truncate text-sm text-neutral-400 peer-placeholder-shown:block peer-autofill:hidden lg:left-[calc(61*var(--u))] lg:text-[calc(18*var(--u))]';
const LINK_CLASSES =
  'cursor-pointer font-medium text-orange-600 underline underline-offset-2 hover:text-orange-700 dark:text-orange-400';

export function LoginForm({ onSubmit, loading = false, error = null }: LoginFormProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setNotice(null);
    const result = loginSchema.safeParse({ email: identifier, password });
    if (!result.success) {
      setValidationError(result.error.issues[0]?.message ?? 'Identifiants invalides.');
      return;
    }
    setValidationError(null);
    await onSubmit(result.data, remember);
  };

  const displayError = validationError ?? error;

  return (
    <form onSubmit={handleSubmit} noValidate>
      {displayError && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-red-400 bg-white px-3.5 py-2.5 text-xs font-medium text-red-600 dark:border-red-700 dark:bg-neutral-950 dark:text-red-400"
        >
          {displayError}
        </p>
      )}

      <div className="relative">
        <input
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          aria-label="Adresse e-mail ou matricule"
          placeholder=" "
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          className={`${INPUT_CLASSES} pr-4`}
        />
        <span aria-hidden="true" className={HINT_CLASSES}>
          <span className="text-neutral-500 dark:text-neutral-300">Adresse e-mail</span> ou matricule
        </span>
        <MdEmail className={INPUT_ICON_CLASSES} />
      </div>

      <div className="relative mt-4 lg:mt-[calc(16*var(--u))]">
        <input
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          aria-label="Mot de passe"
          placeholder=" "
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={`${INPUT_CLASSES} pr-12`}
        />
        <span aria-hidden="true" className={HINT_CLASSES}>
          <span className="text-neutral-500 dark:text-neutral-300">Mot de passe</span>
        </span>
        <MdLock className={INPUT_ICON_CLASSES} />
        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          className="absolute top-1/2 right-3 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center text-neutral-800 dark:text-neutral-300"
        >
          {showPassword ? (
            <MdVisibility className="h-5 w-5 lg:h-[calc(25*var(--u))] lg:w-[calc(25*var(--u))]" />
          ) : (
            <MdVisibilityOff className="h-5 w-5 lg:h-[calc(25*var(--u))] lg:w-[calc(25*var(--u))]" />
          )}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm lg:mt-[calc(23*var(--u))] lg:text-[calc(17*var(--u))] lg:leading-[calc(24*var(--u))]">
        <label className="flex cursor-pointer items-center gap-3 text-neutral-700 lg:gap-[calc(17*var(--u))] dark:text-neutral-200">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-4.5 w-4.5 cursor-pointer accent-neutral-900 lg:h-[calc(20*var(--u))] lg:w-[calc(20*var(--u))] dark:accent-orange-500"
          />
          Se souvenir de moi
        </label>
        <Link to="/forgot-password" className={LINK_CLASSES}>
          Mot de passe oublié ?
        </Link>
      </div>

      <ActionButton
        type="submit"
        loading={loading}
        className="mt-5 w-full border-orange-500! bg-orange-500! py-3.5! font-bold! text-white! dark:border-orange-500! dark:bg-orange-500! dark:text-white! lg:mt-[calc(26*var(--u))] lg:h-[calc(57*var(--u))] lg:py-0! lg:text-[calc(20*var(--u))]!"
        size="lg"
      >
        <span className="inline-flex items-center gap-3">
          Se connecter
          <FiArrowRight className="h-4.5 w-4.5 lg:h-[calc(22*var(--u))] lg:w-[calc(22*var(--u))]" />
        </span>
      </ActionButton>

      <div className="mt-5 flex items-center gap-4 text-xs text-neutral-500 lg:mt-[calc(28*var(--u))] lg:text-[calc(16*var(--u))] lg:leading-[calc(18*var(--u))] dark:text-neutral-400">
        <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
        Ou continuer avec
        <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
      </div>

      <button
        type="button"
        onClick={() => window.location.assign(googleStartUrl())}
        className="mt-4 flex w-full cursor-pointer items-center justify-center gap-3.5 rounded-lg border border-neutral-300 py-3.5 text-sm font-medium text-neutral-900 hover:bg-white lg:mt-[calc(16*var(--u))] lg:h-[calc(57*var(--u))] lg:gap-[calc(17*var(--u))] lg:py-0 lg:text-[calc(18*var(--u))] dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-900"
      >
        <FcGoogle className="h-5.5 w-5.5 lg:h-[calc(27*var(--u))] lg:w-[calc(27*var(--u))]" />
        Se connecter avec Google
      </button>

      {notice && (
        <p role="status" className="mt-3 text-center text-xs text-neutral-600 dark:text-neutral-300">
          {notice}
        </p>
      )}
    </form>
  );
}
