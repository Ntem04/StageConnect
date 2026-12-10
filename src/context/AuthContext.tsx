import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DEMO_AUTH_ENABLED } from '../config/security';
import {
  loginSchema,
  registerSchema,
  studentSessionSchema,
  validateAuthSession,
} from '../middleware/authMiddleware';
import { authApi } from '../services/authApi';
import {
  clearSession,
  hasSessionHint,
  isNetworkError,
  setCsrfToken,
  setSessionHint,
} from '../services/axiosClient';
import type { LoginCredentials, RegisterPayload, StudentProfile } from '../types/student';

const STUDENT_STORAGE_KEY = 'stageconnect_student';

// La session réelle est un cookie HttpOnly posé par le serveur : ce fichier ne manipule jamais de jeton.
// Le profil n'est conservé dans le navigateur que par la démonstration sans serveur (CWE-312).

function purgeStoredStudent(): void {
  try {
    window.localStorage.removeItem(STUDENT_STORAGE_KEY);
    window.sessionStorage.removeItem(STUDENT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function hasStoredStudent(): boolean {
  try {
    return Boolean(
      window.localStorage.getItem(STUDENT_STORAGE_KEY) ?? window.sessionStorage.getItem(STUDENT_STORAGE_KEY),
    );
  } catch {
    return false;
  }
}

function loadStoredStudent(): StudentProfile | null {
  if (!DEMO_AUTH_ENABLED) {
    purgeStoredStudent();
    return null;
  }
  if (!hasSessionHint()) return null;
  try {
    const raw =
      window.localStorage.getItem(STUDENT_STORAGE_KEY) ??
      window.sessionStorage.getItem(STUDENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StudentProfile;
    return studentSessionSchema.safeParse(parsed).success ? parsed : null;
  } catch {
    return null;
  }
}

function saveStoredStudent(profile: StudentProfile, remember = false): void {
  if (!DEMO_AUTH_ENABLED) return;
  try {
    purgeStoredStudent();
    (remember ? window.localStorage : window.sessionStorage).setItem(
      STUDENT_STORAGE_KEY,
      JSON.stringify(profile),
    );
  } catch {
    // Ignore storage errors
  }
}

export interface AuthContextValue {
  student: StudentProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isProfileLoading: boolean;
  login: (credentials: LoginCredentials, remember?: boolean) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  /** Récupère la session ouverte par le serveur (retour de Google). Vrai si elle existe. */
  adoptSession: () => Promise<boolean>;
  refreshProfile: () => Promise<void>;
  updateLocalProfile: (patch: Partial<StudentProfile>) => void;
}

// Profil vide en attendant les données de la base
const EMPTY_STUDENT: StudentProfile = {
  id: '',
  firstName: '',
  lastName: '',
  fullName: '',
  matricule: '',
  email: '',
  phone: '',
  level: '',
  fieldOfStudy: '',
  school: '',
  city: '',
  bio: '',
  completionRate: 0,
  hasCv: false,
  checklist: [
    { key: 'personal', label: 'Informations personnelles', completed: false },
    { key: 'skills', label: 'Compétences', completed: false },
    { key: 'projects', label: 'Projets', completed: false },
    { key: 'cv', label: 'CV', completed: false },
    { key: 'portfolio', label: 'Portfolio', completed: false },
  ],
  skills: [],
  links: [],
  documents: [],
};

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [student, setStudent] = useState<StudentProfile | null>(loadStoredStudent);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isProfileLoading, setIsProfileLoading] = useState(
    () => hasSessionHint() && !loadStoredStudent(),
  );

  const refreshProfile = useCallback(async () => {
    if (!hasSessionHint()) return;
    setIsLoading(true);
    try {
      const session = await authApi.getSession();
      setCsrfToken(session.csrfToken);
      setStudent(session.student);
    } catch {
      // Le serveur ne répond pas : on garde l'état actuel
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    // Au chargement, la session éventuelle se retrouve grâce au cookie : le serveur renvoie le profil
    // et le jeton CSRF (gardé en mémoire seulement).
    if (hasSessionHint()) {
      authApi
        .getSession()
        .then((session) => {
          if (!active) return;
          setCsrfToken(session.csrfToken);
          setStudent(session.student);
        })
        .catch(() => {
          // Session expirée : l'intercepteur s'en charge (401). Serveur injoignable : on reste déconnecté.
        })
        .finally(() => {
          if (active) setIsProfileLoading(false);
        });
    }

    const handleUnauthorized = () => {
      clearSession();
      setStudent(null);
    };

    window.addEventListener('stageconnect:unauthorized', handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener('stageconnect:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = useCallback(async (credentials: LoginCredentials, remember = false) => {
    const parsed = loginSchema.parse(credentials);
    setIsLoading(true);
    try {
      const response = await authApi.login({ ...parsed, remember });
      setCsrfToken(response.csrfToken);
      setSessionHint(remember);
      setStudent(response.student);
    } catch (error) {
      // Connexion fictive uniquement en démonstration ET quand aucun serveur ne répond.
      // Un refus du serveur (mauvais mot de passe, compte verrouillé) reste un refus.
      if (!DEMO_AUTH_ENABLED || !isNetworkError(error)) throw error;
      const identifier = parsed.email.trim();
      const isEmail = identifier.includes('@');
      const fallbackStudent: StudentProfile = {
        ...EMPTY_STUDENT,
        id: 'etu-demo',
        firstName: 'Étudiant',
        lastName: 'StageConnect',
        fullName: 'Étudiant StageConnect',
        email: isEmail ? identifier.toLowerCase() : 'etudiant@stageconnect.cm',
        matricule: !isEmail && identifier ? identifier.toUpperCase() : '19G00123',
      };
      setSessionHint(remember);
      saveStoredStudent(fallbackStudent, remember);
      setStudent(fallbackStudent);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const parsed = registerSchema.parse(payload);
    setIsLoading(true);
    try {
      const response = await authApi.register(parsed);
      setCsrfToken(response.csrfToken);
      setSessionHint(false);
      setStudent(response.student);
    } catch (error) {
      if (!DEMO_AUTH_ENABLED || !isNetworkError(error)) throw error;
      const fallbackStudent: StudentProfile = {
        ...EMPTY_STUDENT,
        id: 'etu-demo',
        firstName: parsed.firstName,
        lastName: parsed.lastName,
        fullName: `${parsed.firstName} ${parsed.lastName}`,
        matricule: parsed.matricule.toUpperCase(),
        email: parsed.email.toLowerCase(),
        phone: parsed.phone,
        level: parsed.level,
        fieldOfStudy: parsed.fieldOfStudy,
        school: parsed.school,
      };
      setSessionHint(false);
      saveStoredStudent(fallbackStudent, false);
      setStudent(fallbackStudent);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const adoptSession = useCallback(async () => {
    setSessionHint(false); // session de navigateur : le cookie du serveur s'arrête à la fermeture
    try {
      const session = await authApi.getSession();
      setCsrfToken(session.csrfToken);
      setStudent(session.student);
      return true;
    } catch {
      clearSession();
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await authApi.logout();
    } catch {
      // On efface toujours la session locale, même si le serveur ne répond pas
    } finally {
      clearSession();
      setStudent(null);
      setIsLoading(false);
    }
  }, []);

  const updateLocalProfile = useCallback((patch: Partial<StudentProfile>) => {
    setStudent((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      // Démonstration seulement : met à jour la copie locale si elle existe
      if (hasStoredStudent()) {
        saveStoredStudent(next, Boolean(window.localStorage.getItem(STUDENT_STORAGE_KEY)));
      }
      return next;
    });
  }, []);

  const isAuthenticated = validateAuthSession(student).authenticated;

  const value = useMemo<AuthContextValue>(
    () => ({
      student,
      isAuthenticated,
      isLoading,
      isProfileLoading,
      login,
      register,
      logout,
      adoptSession,
      refreshProfile,
      updateLocalProfile,
    }),
    [student, isAuthenticated, isLoading, isProfileLoading, login, register, logout, adoptSession, refreshProfile, updateLocalProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
