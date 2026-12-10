import { useState, type FormEvent } from 'react';
import { FaCircleCheck, FaLock, FaShieldHalved } from 'react-icons/fa6';
import { FiEye, FiEyeOff, FiLock, FiRefreshCw } from 'react-icons/fi';
import { ActionButton } from '../../components/ui/ActionButton';

interface ChangePasswordFormProps {
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{12,}$/;

const TIPS = [
  'Utilisez au moins 12 caractères',
  'Mélangez majuscules, minuscules et chiffres',
  'Ne partagez jamais votre mot de passe',
];

function PasswordInput({
  label,
  value,
  autoComplete,
  onChange,
}: {
  label: string;
  value: string;
  autoComplete: 'current-password' | 'new-password';
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <FiLock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-neutral-500" />
      <input
        type={visible ? 'text' : 'password'}
        aria-label={label}
        placeholder={label}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-neutral-200 bg-white py-3 pr-12 pl-12 text-sm text-ellipsis text-neutral-900 placeholder:text-neutral-500 focus:border-neutral-400 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        className="absolute top-1/2 right-3 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center text-neutral-600 dark:text-neutral-400"
      >
        {visible ? <FiEyeOff className="h-4 w-4" /> : <FiEye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function ChangePasswordForm({ onChangePassword }: ChangePasswordFormProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError('Veuillez saisir votre mot de passe actuel.');
      return;
    }
    if (!STRONG_PASSWORD_REGEX.test(newPassword)) {
      setError('Utilisez au moins 12 caractères avec majuscule, minuscule et chiffre.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }

    setSaving(true);
    try {
      await onChangePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Mot de passe mis à jour avec succès.');
    } catch {
      setError('Le mot de passe n’a pas été modifié. Vérifiez le mot de passe actuel puis réessayez.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="@container rounded-xl border border-neutral-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950"
    >
      <h2 className="flex items-center gap-3 text-lg font-bold text-neutral-900 dark:text-white">
        <FaLock className="h-4.5 w-4.5" />
        Changer votre mot de passe
      </h2>

      <div className="mt-3 grid grid-cols-1 gap-5 @2xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @2xl:gap-8">
        <div className="space-y-3">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Pour votre sécurité, utilisez un mot de passe fort.
          </p>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-400 bg-white px-3.5 py-2 text-xs font-medium text-red-600 dark:border-red-700 dark:bg-neutral-950 dark:text-red-400"
            >
              {error}
            </p>
          )}
          {success && (
            <p
              role="status"
              className="rounded-lg border border-emerald-400 bg-white px-3.5 py-2 text-xs font-medium text-emerald-600 dark:border-emerald-700 dark:bg-neutral-950 dark:text-emerald-400"
            >
              {success}
            </p>
          )}

          <PasswordInput
            label="Mot de passe actuel"
            autoComplete="current-password"
            value={currentPassword}
            onChange={setCurrentPassword}
          />
          <PasswordInput
            label="Nouveau mot de passe"
            autoComplete="new-password"
            value={newPassword}
            onChange={setNewPassword}
          />
          <PasswordInput
            label="Confirmer le nouveau mot de passe"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={setConfirmPassword}
          />
          <ActionButton
            type="submit"
            loading={saving}
            icon={<FiRefreshCw className="h-4 w-4" />}
            className="w-full py-3! font-bold!"
          >
            Changer le mot de passe
          </ActionButton>
        </div>

        <div className="rounded-lg bg-orange-50 p-4 sm:p-6 dark:bg-orange-950/30">
          <h3 className="flex items-center gap-4 text-base font-bold text-neutral-900 dark:text-white">
            <FaShieldHalved className="h-8 w-8 text-orange-500" />
            Conseils de sécurité
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-neutral-800 dark:text-neutral-200">
            {TIPS.map((tip) => (
              <li key={tip} className="flex items-start gap-3">
                <FaCircleCheck className="mt-0.5 h-4.5 w-4.5 shrink-0 text-orange-500" />
                {tip}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </form>
  );
}
