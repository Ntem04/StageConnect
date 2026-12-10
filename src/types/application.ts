export type ApplicationStatus =
  | 'En attente'
  | 'Vue'
  | 'En entretien'
  | 'Acceptée'
  | 'Refusée';

export interface ApplicationStep {
  id: string;
  label: string;
  date?: string;
  description?: string;
  completed: boolean;
  current?: boolean;
}

export interface Application {
  id: string;
  internshipId: string;
  position: string;
  company: string;
  city: string;
  duration: string;
  type: string;
  appliedAt: string;
  status: ApplicationStatus;
  notes?: string;
  hasPdfReceipt?: boolean;
  logoUrl?: string;
  steps: ApplicationStep[];
}

export interface ApplicationStats {
  total: number;
  pending: number;
  viewed: number;
  interview: number;
  accepted: number;
  rejected: number;
}

export interface CreateApplicationPayload {
  internshipId: string;
  coverLetter?: string;
  cvDocumentId?: string;
}
