import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { compression } from 'vite-plugin-compression2';

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

/** Origine de l'API quand elle est sur un autre site ; null si elle est sur le même (« /api »). */
function resolveApiOrigin(apiBaseUrl: string | undefined): string | null {
  if (!apiBaseUrl || apiBaseUrl.startsWith('/')) return null;
  try {
    return new URL(apiBaseUrl).origin;
  } catch {
    return null;
  }
}

/**
 * Politique de sécurité du contenu (OWASP A05, CWE-79) : seuls les scripts du site s'exécutent,
 * et les données ne partent que vers le site et son API. Aucun joker « https: ».
 */
function buildCsp({ apiOrigin, demo }: { apiOrigin: string | null; demo: boolean }): string {
  const api = apiOrigin ? ` ${apiOrigin}` : '';
  return [
    "default-src 'self'",
    "script-src 'self'",
    // Styles en ligne : attributs style de React (largeurs, images de fond), pas de script
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    `img-src 'self' data: blob:${api}`,
    `connect-src 'self'${api}`,
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // Une API locale en HTTP (démonstration, essai sur localhost) ne doit pas être mise à niveau
    ...(demo || apiOrigin?.startsWith('http://') ? [] : ['upgrade-insecure-requests']),
  ].join('; ');
}

/** Insère la politique dans la page du build (les en-têtes serveur la renforcent : voir deploy/). */
function cspMetaPlugin(csp: string): Plugin {
  return {
    name: 'stageconnect-csp-meta',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`);
    },
  };
}

// Domaines ngrok autorisés (évite allowedHosts: true pour prévenir le DNS rebinding)
const NGROK_ALLOWED_HOSTS = [
  '.ngrok-free.app',
  '.ngrok-free.dev',
  '.ngrok.io',
  '.ngrok.app',
];

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const demo = mode === 'demo';
  const csp = buildCsp({ apiOrigin: resolveApiOrigin(env.VITE_API_BASE_URL), demo });

  const previewHeaders = {
    ...SECURITY_HEADERS,
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
    'Cross-Origin-Opener-Policy': 'same-origin',
    // frame-ancestors n'existe qu'en en-tête, pas dans la balise meta
    'Content-Security-Policy': `${csp}; frame-ancestors 'none'`,
  };

  return {
    plugins: [
      react(),
      tailwindcss(),
      cspMetaPlugin(csp),
      compression({
        algorithms: ['gzip', 'brotliCompress'],
        threshold: 512,
        exclude: [/\.(br)$/, /\.(gz)$/],
      }),
    ],
    server: {
      host: true,
      port: 5173,
      allowedHosts: NGROK_ALLOWED_HOSTS,
      headers: SECURITY_HEADERS,
    },
    preview: {
      host: true,
      port: 4173,
      allowedHosts: NGROK_ALLOWED_HOSTS,
      headers: previewHeaders,
    },
    build: {
      target: 'es2022',
      sourcemap: false,
      cssMinify: true,
      modulePreload: {
        polyfill: false,
      },
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/react-router') ||
              id.includes('node_modules/scheduler/')
            ) {
              return 'react-vendor';
            }
            if (id.includes('node_modules/axios/')) {
              return 'http-vendor';
            }
            return undefined;
          },
        },
      },
    },
  };
});
