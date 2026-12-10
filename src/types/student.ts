export interface StudentLink {
  id: string;
  label: string;
  url: string;
  platform: 'github' | 'linkedin' | 'website' | 'other';
}

export interface StudentDocument {
  id: string;
  title: string;
  type: 'cv' | 'portfolio' | 'attestation' | 'other';
  fileName: string;
  sizeLabel: string;
  uploadedAt: string;
  downloadUrl?: string;
}

export interface ProfileChecklistItem {
  key: 'personal' | 'skills' | 'projects' | 'cv' | 'portfolio';
  label: string;
  completed: boolean;
}

export interface StudentProfile {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  matricule: string;
  email: string;
  /** Renseigné par le serveur ; absent en démonstration. */
  emailVerified?: boolean;
  phone: string;
  level: string;
  fieldOfStudy: string;
  school: string;
  city: string;
  bio?: string;
  avatarUrl?: string;
  completionRate: number;
  checklist: ProfileChecklistItem[];
  skills: string[];
  links: StudentLink[];
  documents: StudentDocument[];
  hasCv: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
  remember?: boolean;
}

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  matricule: string;
  email: string;
  phone: string;
  level: string;
  fieldOfStudy: string;
  school: string;
  password: string;
  acceptedTerms: boolean;
}

/** La session elle-même est dans un cookie HttpOnly : le serveur n'envoie que le profil et le jeton CSRF. */
export interface AuthResponse {
  csrfToken: string;
  student: StudentProfile;
}
