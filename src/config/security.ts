/**
 * Mode démonstration : permet de naviguer sans serveur (connexion et enregistrements fictifs).
 * Actif uniquement en développement (`npm run dev`) ou dans un build volontairement
 * marqué `--mode demo`. Un build de production normal ne contient jamais ce code :
 * sans serveur, la connexion échoue (CWE-287, CWE-798).
 */
export const DEMO_AUTH_ENABLED: boolean =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_AUTH === 'true';
