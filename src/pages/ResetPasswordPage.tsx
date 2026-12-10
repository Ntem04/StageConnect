import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ActionButton } from '../components/ui/ActionButton';
import { AuthCardLayout, FIELD_CLASSES, TEXT_LINK_CLASSES } from '../features/auth/AuthCardLayout';
import { resetPasswordSchema } from '../middleware/authMiddleware';
import { authApi } from '../services/authApi';
import { isNetworkError } from '../services/axiosClient';

type Status = 'form' | 'done' | 'expired';

export function ResetPasswordPage() {
  // Le jeton est lu une fois, puis retiré de l'adresse : il ne reste ni dans la barre d'adresse,
  // ni dans l'historique, ni dans l'en-tête Referer des requêtes suivantes.
  const [token] = useState(() => new URLSearchParams(window.location.search).get('token') ?? '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<Status>(token ? 'form' : 'expired');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname);
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = resetPasswordSchema.safeParse({ newPassword, confirmation });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Vérifiez le mot de passe saisi.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await authApi.resetPassword(token, parsed.data.newPassword);
      setStatus('done');
    } catch (err) {
      if (isNetworkError(err)) {
        setError('Le service est momentanément indisponible. Réessayez plus tard.');
      } else {
        setStatus('expired');
      }
    } finally {
      setLoading(false);
    }
  };

  if (status === 'done') {
    return (
      <AuthCardLayout title="Mot de passe mis à jour">
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          Votre mot de passe a été modifié. Les autres appareils ont été déconnectés.
        </p>
        <Link
          to="/login"
          className="mt-6 flex w-full items-center justify-center rounded-lg bg-neutral-900 py-3.5 text-sm font-bold text-white hover:bg-neutral-800 dark:bg-white dark:text-black"
        >
          Se connecter
        </Link>
      </AuthCardLayout>
    );
  }

  if (status === 'expired') {
    return (
      <AuthCardLayout title="Lien invalide ou expiré">
        <p className="text-center text-sm text-neutral-600 dark:text-neutral-400">
          Ce lien a déjà servi ou n’est plus valable. Demandez-en un nouveau.
        </p>
        <Link
          to="/forgot-password"
          className="mt-6 flex w-full items-center justify-center rounded-lg bg-neutral-900 py-3.5 text-sm font-bold text-white hover:bg-neutral-800 dark:bg-white dark:text-black"
        >
          Recevoir un nouveau lien
        </Link>
      </AuthCardLayout>
    );
  }

  return (
    <AuthCardLayout title="Nouveau mot de passe" subtitle="12 caractères minimum, avec majuscule, minuscule et chiffre">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
          >
            {error}
          </p>
        )}
        <input
          type="password"
          autoComplete="new-password"
          aria-label="Nouveau mot de passe"
          placeholder="Nouveau mot de passe"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className={FIELD_CLASSES}
        />
        <input
          type="password"
          autoComplete="new-password"
          aria-label="Confirmer le nouveau mot de passe"
          placeholder="Confirmer le nouveau mot de passe"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          className={FIELD_CLASSES}
        />
        <ActionButton type="submit" loading={loading} size="lg" className="w-full py-3.5! font-bold!">
          Enregistrer le mot de passe
        </ActionButton>
      </form>
      <p className="mt-6 text-center text-sm text-neutral-700 dark:text-neutral-300">
        <Link to="/login" className={TEXT_LINK_CLASSES}>
          Retour à la connexion
        </Link>
      </p>
    </AuthCardLayout>
  );
}
