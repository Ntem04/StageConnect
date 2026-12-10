export type ProjectCategory = 'Web' | 'Mobile' | 'Data' | 'Sécurité' | 'Autre';

export interface PortfolioProject {
  id: string;
  title: string;
  category: ProjectCategory;
  shortDescription: string;
  fullDescription: string;
  technologies: string[];
  imageUrl?: string;
  repoUrl?: string;
  demoUrl?: string;
  createdAt: string;
}

export interface PortfolioStats {
  projectsCount: number;
  documentsCount: number;
  skillsCount: number;
  linksCount: number;
}

export interface CreateProjectPayload {
  title: string;
  category: ProjectCategory;
  shortDescription: string;
  fullDescription: string;
  technologies: string[];
  repoUrl?: string;
  demoUrl?: string;
}
