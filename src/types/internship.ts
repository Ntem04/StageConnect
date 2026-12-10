export type InternshipType = 'Académique' | 'Professionnel' | 'Vacances';

export type InternshipDuration = '1 mois' | '2 mois' | '3 mois' | '6 mois';

export interface InternshipOffer {
  id: string;
  title: string;
  company: string;
  city: string;
  type: InternshipType;
  duration: InternshipDuration;
  category: string;
  description: string;
  requirements: string[];
  postedAt: string;
  deadline?: string;
  stipend?: string;
  remote?: boolean;
  logoUrl?: string;
}

export type DurationRange = '1-3' | '3-6' | '6+';

export interface InternshipFilters {
  query: string;
  city: string;
  types: InternshipType[];
  durations: DurationRange[];
  category: string;
  sortBy: 'recent' | 'company' | 'duration';
}
