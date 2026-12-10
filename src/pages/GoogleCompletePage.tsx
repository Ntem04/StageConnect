import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ActionButton } from '../components/ui/ActionButton';
import { Spinner } from '../components/ui/Spinner';
import { AuthCardLayout, FIELD_CLASSES, TEXT_LINK_CLASSES } from '../features/auth/AuthCardLayout';
import { LEVELS, SCHOOLS } from '../features/auth/RegisterForm';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../services/authApi';
import { isNetworkError } from '../services/axiosClient';

type Status = 'loading' | 'ready' | 'expired';

const MATRICULE_REGEX = /^[A-Za-z0-9-]{5,20}$/;

/** Première connexion avec Google : il manque le matricule et l'acceptation des conditions. */
export function GoogleCompletePage() {
  const { adoptSession } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status>('loading');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [matricule, setMatricule] = useState('');
  const [phone, setPhone] = useState('');
  const [level, setLevel] = useState('');
  const [school, setSchool] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    authApi
      .getGooglePending()
      .then((pending) => {
        if (!active) return;
        setEmail(pending.email);
        setFirstName(pending.firstName);
        setLastName(pending.lastName);
        setStatus('ready');
      })
      .catch(() => {
        if (active) setStatus('expired');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!MATRICULE_REGEX.test(matricule.trim())) {
      setError('Matricule invalide (5 à 20 caractères : lettres, chiffres, tirets).');
      return;
    }
    if (!level || !school) {
      setError('Choisissez votre niveau d’études et votre établissement.');
      return;
    }
    if (!accepted) {
      setError('Vous devez accepter les conditions d’utilisation.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await authApi.completeGoogleSignup({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        matricule: matricule.trim(),
        phone: phone.trim(),
        level,
        acceptedTerms: true,
      });
      const ok = await adoptSession();
      void navigate(ok ? '/' : '/login?error=google_failed', { replace: true });
    } catch (err) {
      setError(
        isNetworkError(err)
          ? 'Le service est momentanément indisponible. Réessayez plus tard.'
          : 'Impossible de créer le compte avec ces informations. Vérifiez-les ou recommencez avec Google.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (status === 'loading') {
    return (
      <AuthCardLayout title="Un instant…">
        <div role="status" className="flex justify-center py-6">
          <Spinner size="lg" />
        </div>
      </AuthCardLayout>
    );
  }

  if (status === 'expired') {
    return (
      <AuthCardLayout title="Inscription expirée">
        <p className="text-center text-sm text-neutral-600 dark:text-neutral-400">
          Cette étape n’est plus disponible. Recommencez avec Google depuis la page de connexion.
        </p>
        <Link
          to="/login"
          className="mt-6 flex w-full items-center justify-center rounded-lg bg-neutral-900 py-3.5 text-sm font-bold text-white hover:bg-neutral-800 dark:bg-white dark:text-black"
        >
          Retour à la connexion
        </Link>
      </AuthCardLayout>
    );
  }

  return (
    <AuthCardLayout title="Finalisez votre inscription" subtitle={`Compte Google : ${email}`}>
      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
          >
            {error}
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
          <input aria-label="Prénom" placeholder="Prénom" autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={FIELD_CLASSES} />
          <input aria-label="Nom" placeholder="Nom" autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} className={FIELD_CLASSES} />
        </div>
        <input aria-label="Matricule (ex: 19G00123)" placeholder="Matricule (ex: 19G00123)" autoComplete="off" value={matricule} onChange={(e) => setMatricule(e.target.value)} className={FIELD_CLASSES} />
        <input aria-label="Téléphone" placeholder="Téléphone (facultatif)" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={FIELD_CLASSES} />
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
          <select aria-label="Niveau d’études" value={level} onChange={(e) => setLevel(e.target.value)} className={`${FIELD_CLASSES} cursor-pointer`}>
            <option value="" disabled>Niveau d’études</option>
            {LEVELS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select aria-label="Établissement" value={school} onChange={(e) => setSchool(e.target.value)} className={`${FIELD_CLASSES} cursor-pointer`}>
            <option value="" disabled>Établissement</option>
            {SCHOOLS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        <label className="flex cursor-pointer items-start gap-3 text-xs text-neutral-800 dark:text-neutral-200">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-orange-500" />
          <span>J’accepte les conditions d’utilisation et la politique de confidentialité.</span>
        </label>
        <ActionButton type="submit" loading={saving} size="lg" className="w-full border-orange-500! bg-orange-500! py-3.5! font-bold! text-white! hover:bg-orange-600!">
          Créer mon compte
        </ActionButton>
      </form>
      <p className="mt-5 text-center text-sm text-neutral-700 dark:text-neutral-300">
        <Link to="/login" className={TEXT_LINK_CLASSES}>
          Annuler
        </Link>
      </p>
    </AuthCardLayout>
  );
}
