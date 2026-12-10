import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import './index.css';

// Forcer HTTPS sur tout domaine public (hors localhost / loopback de dev)
if (
  window.location.protocol === 'http:' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'
) {
  window.location.replace(
    `https://${window.location.host}${window.location.pathname}${window.location.search}${window.location.hash}`,
  );
}

// Anti-clickjacking (CWE-1021), en complément de frame-ancestors / X-Frame-Options côté serveur :
// intégrée dans la page d'un autre site, l'application se masque au lieu de s'afficher.
if (window.self !== window.top) {
  document.documentElement.style.display = 'none';
  try {
    window.top!.location.href = window.self.location.href;
  } catch {
    // Navigation du parent refusée : l'application reste masquée
  }
}

// Police ajoutée par script : une réponse lente de Google ne doit pas retarder l'affichage
const font = document.createElement('link');
font.rel = 'stylesheet';
font.href = 'https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400..800&display=swap';
document.head.appendChild(font);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // Service worker registration failure is non-fatal
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
);
