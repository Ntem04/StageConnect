import axios from 'axios';
import { clearDataCache } from './dataCache';

// En production, l'API est servie sur la même origine (/api) sauf configuration explicite en HTTPS
const DEFAULT_API_URL = import.meta.env.DEV ? 'http://localhost:5000/api' : '/api';

function isLoopbackHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (!configured) return DEFAULT_API_URL;
  // Chemin relatif sur la même origine (jamais « // » : adresse relative au protocole)
  if (configured.startsWith('/') && !configured.startsWith('//')) {
    return configured.replace(/\/+$/, '');
  }
  try {
    const parsed = new URL(configured);
    // Jeton et données personnelles : HTTPS obligatoire, sauf boucle locale (CWE-319)
    const secure =
      parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLoopbackHost(parsed.hostname));
    if (secure) return configured.replace(/\/+$/, '');
  } catch {
    // Fallback to safe default
  }
  return DEFAULT_API_URL;
}

// La session est un cookie HttpOnly posé par le serveur : illisible par ce code, donc par une faille XSS
// (CWE-922). On ne garde qu'un indice « une session existe » pour savoir s'il faut la demander au
// chargement, et le jeton CSRF en mémoire seulement (perdu à la fermeture de l'onglet, redemandé ensuite).
const SESSION_HINT_KEY = 'stageconnect_session';
const STUDENT_STORAGE_KEY = 'stageconnect_student';

let csrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  csrfToken = token;
}

export function hasSessionHint(): boolean {
  try {
    return (
      window.localStorage.getItem(SESSION_HINT_KEY) === '1' ||
      window.sessionStorage.getItem(SESSION_HINT_KEY) === '1'
    );
  } catch {
    return false;
  }
}

/** Sans « Se souvenir de moi », l'indice (et le cookie du serveur) s'arrêtent à la fermeture de l'onglet. */
export function setSessionHint(remember: boolean): void {
  clearDataCache();
  try {
    window.localStorage.removeItem(SESSION_HINT_KEY);
    window.sessionStorage.removeItem(SESSION_HINT_KEY);
    (remember ? window.localStorage : window.sessionStorage).setItem(SESSION_HINT_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

export function clearSession(): void {
  csrfToken = null;
  clearDataCache();
  try {
    for (const storage of [window.localStorage, window.sessionStorage]) {
      storage.removeItem(SESSION_HINT_KEY);
      storage.removeItem(STUDENT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
/** Vrai quand le serveur n'a pas répondu (coupure, serveur arrêté, délai dépassé). */
export function isNetworkError(error: unknown): boolean {
  return axios.isAxiosError(error) && !error.response;
}

/**
 * Lien externe saisi par l'étudiant : HTTPS uniquement.
 * Refuse javascript:, data:, file: (CWE-79) et le HTTP en clair (CWE-319).
 */
export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    return new URL(rawUrl).protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Adresse d'image provenant de l'API : chemin du site, HTTPS, blob ou petite image encodée.
 * Refuse tout le reste, y compris les SVG encodés, qui peuvent contenir du script.
 */
export function safeImageUrl(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  if (raw.startsWith('blob:')) return raw;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(raw)) return raw;
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:') return raw;
    if (parsed.protocol === 'http:' && isLoopbackHost(parsed.hostname)) return raw;
  } catch {
    // Adresse invalide
  }
  return undefined;
}

const ALLOWED_DOCUMENT_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const ALLOWED_DOCUMENT_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 Mo

export function validateUploadFile(file: File): string | null {
  const dotIndex = file.name.lastIndexOf('.');
  const ext = dotIndex >= 0 ? file.name.slice(dotIndex).toLowerCase() : '';

  if (!ALLOWED_DOCUMENT_EXTENSIONS.has(ext) || !ALLOWED_DOCUMENT_MIMES.has(file.type)) {
    return 'Format non autorisé. Seuls les fichiers PDF, DOC et DOCX sont acceptés.';
  }
  if (file.size === 0) {
    return 'Le fichier sélectionné est vide.';
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return 'Le fichier dépasse la taille maximale autorisée (5 Mo).';
  }
  return null;
}

export function triggerSafeBlobDownload(blob: Blob, filename: string): void {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_') || 'document.pdf';
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}

export const API_BASE_URL = resolveApiBaseUrl();

/** Départ de la connexion Google : navigation complète (pas un appel XHR), le navigateur part chez Google. */
export function googleStartUrl(): string {
  return `${API_BASE_URL}/auth/google/start`;
}

export const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  // Envoie le cookie de session à l'API (CORS limité aux origines listées côté serveur)
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

/** Le jeton CSRF ne part que vers l'API : jamais vers une adresse absolue d'un autre site (CWE-201). */
function targetsApiOrigin(url: string | undefined): boolean {
  try {
    const apiOrigin = new URL(axiosClient.defaults.baseURL ?? '/', window.location.origin).origin;
    const isAbsolute = /^[a-z][a-z0-9+.-]*:/i.test(url ?? '') || (url ?? '').startsWith('//');
    return !isAbsolute || new URL(url ?? '', window.location.origin).origin === apiOrigin;
  } catch {
    return false;
  }
}

const SAFE_METHODS = new Set(['get', 'head', 'options']);

// Toute écriture porte le jeton CSRF de la session : une page tierce ne peut pas le deviner (CWE-352)
axiosClient.interceptors.request.use((config) => {
  const method = (config.method ?? 'get').toLowerCase();
  if (csrfToken && !SAFE_METHODS.has(method) && targetsApiOrigin(config.url)) {
    config.headers['X-CSRF-Token'] = csrfToken;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      window.dispatchEvent(new CustomEvent('stageconnect:unauthorized'));
    }
    return Promise.reject(error);
  },
);
