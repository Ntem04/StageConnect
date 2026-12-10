import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ActionButton } from '../components/ui/ActionButton';
import { AuthCardLayout, FIELD_CLASSES, TEXT_LINK_CLASSES } from '../features/auth/AuthCardLayout';
import { forgotPasswordSchema } from '../middleware/authMiddleware';
import { authApi } from '../services/authApi';
import { isNetworkError } from '../services/axiosClient';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError('Saisissez une adresse e-mail valide.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await authApi.forgotPassword(parsed.data.email);
      setSent(true);
    } catch (err) {
      setError(
        isNetworkError(err)
          ? 'Le service est momentanément indisponible. Réessayez plus tard.'
          : 'Trop de demandes. Réessayez dans quelques minutes.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardLayout
      title="Mot de passe oublié"
      subtitle="Nous vous envoyons un lien pour en choisir un nouveau"
    >
      {sent ? (
        <div role="status" className="space-y-4 text-center">
          {/* Même message que l'adresse existe ou non : on ne révèle pas qui est inscrit */}
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
            Si cette adresse correspond à un compte, un e-mail vient d’être envoyé. Le lien est valable 30 minutes.
          </p>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Rien reçu ? Vérifiez vos courriers indésirables, puis réessayez.
          </p>
        </div>
      ) : (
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
            type="email"
            autoComplete="email"
            aria-label="Adresse e-mail"
            placeholder="Adresse e-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={FIELD_CLASSES}
          />
          <ActionButton type="submit" loading={loading} size="lg" className="w-full py-3.5! font-bold!">
            Envoyer le lien
          </ActionButton>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-neutral-700 dark:text-neutral-300">
        <Link to="/login" className={TEXT_LINK_CLASSES}>
          Retour à la connexion
        </Link>
      </p>
    </AuthCardLayout>
  );
}
