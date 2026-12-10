import type { DurationRange, InternshipType } from '../../types/internship';

export const CITIES = ['Douala', 'Yaoundé', 'Bafoussam', 'Garoua', 'Buea'];

export const TYPES: InternshipType[] = ['Académique', 'Professionnel', 'Vacances'];

export const CATEGORIES = [
  'Développement Web',
  'Marketing',
  'Finance',
  'Data & IA',
  'Cybersécurité',
  'Mobile',
  'Réseaux & Cloud',
];

export const DURATION_RANGES: {
  value: DurationRange;
  label: string;
  matches: (months: number) => boolean;
}[] = [
  { value: '1-3', label: '1 à 3 mois', matches: (m) => m >= 1 && m <= 3 },
  { value: '3-6', label: '3 à 6 mois', matches: (m) => m >= 3 && m <= 6 },
  { value: '6+', label: 'Plus de 6 mois', matches: (m) => m > 6 },
];
