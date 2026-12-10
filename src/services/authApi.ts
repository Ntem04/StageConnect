import { isStudentProfile } from '../middleware/authMiddleware';
import { axiosClient, setCsrfToken } from './axiosClient';
import type {
  AuthResponse,
  LoginCredentials,
  RegisterPayload,
  StudentProfile,
} from '../types/student';

/** Une page HTML ou un JSON inattendu ne doit jamais devenir une session (CWE-20). */
function assertAuthResponse(data: AuthResponse): AuthResponse {
  if (typeof data?.csrfToken !== 'string' || !data.csrfToken || !isStudentProfile(data.student)) {
    throw new Error('Réponse du serveur invalide.');
  }
  return data;
}

export const authApi = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const { data } = await axiosClient.post<AuthResponse>('/auth/login', credentials);
    return assertAuthResponse(data);
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const { data } = await axiosClient.post<AuthResponse>('/auth/register', payload);
    return assertAuthResponse(data);
  },

  /** Session en cours (cookie) : profil et jeton CSRF. */
  async getSession(): Promise<AuthResponse> {
    const { data } = await axiosClient.get<AuthResponse>('/auth/session');
    return assertAuthResponse(data);
  },

  async getCurrentStudent(): Promise<StudentProfile> {
    const { data } = await axiosClient.get<StudentProfile>('/auth/me');
    if (!isStudentProfile(data)) throw new Error('Réponse du serveur invalide.');
    return data;
  },

  /** Réponse identique que l'adresse existe ou non (le serveur ne dit jamais qui est inscrit). */
  async forgotPassword(email: string): Promise<void> {
    await axiosClient.post('/auth/forgot-password', { email });
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await axiosClient.post('/auth/reset-password', { token, newPassword });
  },

  async verifyEmail(token: string): Promise<void> {
    await axiosClient.post('/auth/verify-email', { token });
  },

  async sendVerification(): Promise<void> {
    await axiosClient.post('/auth/send-verification');
  },

  /** Identité Google en attente de finalisation (cookie posé au retour de Google). */
  async getGooglePending(): Promise<{ email: string; firstName: string; lastName: string }> {
    const { data } = await axiosClient.get<{ email: string; firstName: string; lastName: string }>('/auth/google/pending');
    return data;
  },

  async completeGoogleSignup(payload: {
    firstName: string;
    lastName: string;
    matricule: string;
    phone: string;
    level: string;
    acceptedTerms: boolean;
  }): Promise<void> {
    await axiosClient.post('/auth/google/complete', payload);
  },

  async logout(): Promise<void> {
    await axiosClient.post('/auth/logout');
  },

  async updateProfile(patch: Partial<StudentProfile>): Promise<StudentProfile> {
    const { data } = await axiosClient.patch<StudentProfile>('/students/me', patch);
    return data;
  },

  async uploadAvatar(file: File): Promise<{ avatarUrl: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await axiosClient.post<{ avatarUrl: string }>('/students/me/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<void> {
    // Le serveur ouvre une nouvelle session (nouveau cookie) : on remplace le jeton CSRF en mémoire
    const { data } = await axiosClient.post<{ csrfToken?: string }>('/auth/change-password', payload);
    if (typeof data?.csrfToken === 'string' && data.csrfToken) setCsrfToken(data.csrfToken);
  },
};
