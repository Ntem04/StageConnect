import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoadingOverlay } from '../components/ui/LoadingOverlay';
import { useAuth } from '../hooks/useAuth';

/** Arrivée après Google : le serveur a posé le cookie de session, on récupère le profil puis on entre. */
export function GoogleDonePage() {
  const { adoptSession } = useAuth();
  const navigate = useNavigate();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void adoptSession().then((ok) => {
      void navigate(ok ? '/' : '/login?error=google_failed', { replace: true });
    });
  }, [adoptSession, navigate]);

  return <LoadingOverlay visible fullScreen message="Connexion en cours…" />;
}
