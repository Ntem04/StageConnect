/**
 * Mode démonstration : permet de naviguer sans serveur (connexion et enregistrements fictifs).
 *
 * Il ne s'active QUE sur demande explicite : un build `--mode demo` (`npm run build:demo`) ou
 * `npm run dev:demo`. Ni `npm run dev` ni un build de production ne le contiennent : sans serveur,
 * ou avec un mauvais mot de passe, la connexion échoue (CWE-287, CWE-798).
 */
export const DEMO_AUTH_ENABLED: boolean = import.meta.env.VITE_ENABLE_DEMO_AUTH === 'true';
