import { useState } from 'react';
import { MdMarkEmailUnread } from 'react-icons/md';
import { ActionButton } from '../../components/ui/ActionButton';
import { useAuth } from '../../hooks/useAuth';
import { authApi } from '../../services/authApi';

type State = 'idle' | 'sending' | 'sent' | 'error';

/** Rappel affiché tant que l'adresse e-mail n'est pas confirmée, avec renvoi du lien. */
export function EmailVerificationBanner() {
  const { student } = useAuth();
  const [state, setState] = useState<State>('idle');

  // Seulement quand le serveur dit explicitement « non confirmée » (jamais en démonstration)
  if (student?.emailVerified !== false) return null;

  const resend = async () => {
    setState('sending');
    try {
      await authApi.sendVerification();
      setState('sent');
    } catch {
      setState('error');
    }
  };

  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-neutral-900 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-neutral-100"
    >
      <MdMarkEmailUnread className="h-5 w-5 shrink-0 text-orange-600 dark:text-orange-400" />
      <p className="min-w-0 flex-1">
        {state === 'sent'
          ? 'E-mail envoyé. Ouvrez le lien reçu pour confirmer votre adresse.'
          : state === 'error'
            ? 'Envoi impossible pour le moment. Réessayez dans quelques minutes.'
            : 'Confirmez votre adresse e-mail pour sécuriser votre compte et récupérer votre mot de passe.'}
      </p>
      {state !== 'sent' && (
        <ActionButton variant="outline" size="sm" loading={state === 'sending'} onClick={resend}>
          Renvoyer le lien
        </ActionButton>
      )}
    </div>
  );
}
