import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Spinner } from '../components/ui/Spinner';
import { AuthCardLayout } from '../features/auth/AuthCardLayout';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../services/authApi';
import { isNetworkError } from '../services/axiosClient';

type Status = 'loading' | 'success' | 'invalid' | 'unavailable';

export function VerifyEmailPage() {
  const { isAuthenticated, refreshProfile } = useAuth();
  const [status, setStatus] = useState<Status>('loading');
  const started = useRef(false);

  useEffect(() => {
    // Le lien ne sert qu'une fois : un seul appel, même quand React rejoue l'effet en développement
    if (started.current) return;
    started.current = true;

    const token = new URLSearchParams(window.location.search).get('token') ?? '';
    window.history.replaceState(null, '', window.location.pathname); // jeton retiré de l'adresse
    if (!token) {
      setStatus('invalid');
      return;
    }
    authApi
      .verifyEmail(token)
      .then(() => {
        setStatus('success');
        void refreshProfile(); // retire le bandeau « confirmez votre adresse » si l'étudiant est connecté
      })
      .catch((err: unknown) => setStatus(isNetworkError(err) ? 'unavailable' : 'invalid'));
  }, [refreshProfile]);

  const destination = isAuthenticated ? { to: '/', label: 'Aller au tableau de bord' } : { to: '/login', label: 'Se connecter' };

  return (
    <AuthCardLayout title="Confirmation de l’adresse e-mail">
      {status === 'loading' && (
        <div role="status" className="flex flex-col items-center gap-3 py-4 text-sm text-neutral-600 dark:text-neutral-300">
          <Spinner size="lg" />
          Vérification en cours…
        </div>
      )}
      {status === 'success' && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          Votre adresse e-mail est confirmée.
        </p>
      )}
      {status === 'invalid' && (
        <p role="alert" className="text-center text-sm text-neutral-600 dark:text-neutral-400">
          Ce lien a déjà servi ou n’est plus valable. Connectez-vous : un bandeau vous permettra d’en recevoir un nouveau.
        </p>
      )}
      {status === 'unavailable' && (
        <p role="alert" className="text-center text-sm text-neutral-600 dark:text-neutral-400">
          Le service est momentanément indisponible. Rouvrez ce lien dans quelques minutes.
        </p>
      )}
      {status !== 'loading' && (
        <Link
          to={destination.to}
          className="mt-6 flex w-full items-center justify-center rounded-lg bg-neutral-900 py-3.5 text-sm font-bold text-white hover:bg-neutral-800 dark:bg-white dark:text-black"
        >
          {destination.label}
        </Link>
      )}
    </AuthCardLayout>
  );
}
