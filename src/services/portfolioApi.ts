import { axiosClient } from './axiosClient';
import type { CreateProjectPayload, PortfolioProject } from '../types/project';
import type { StudentDocument, StudentLink } from '../types/student';

export const portfolioApi = {
  async listProjects(): Promise<PortfolioProject[]> {
    const { data } = await axiosClient.get<PortfolioProject[]>('/portfolio/projects');
    return data;
  },

  async createProject(payload: CreateProjectPayload): Promise<PortfolioProject> {
    const { data } = await axiosClient.post<PortfolioProject>('/portfolio/projects', payload);
    return data;
  },

  async updateProject(
    projectId: string,
    payload: Partial<CreateProjectPayload>,
  ): Promise<PortfolioProject> {
    const { data } = await axiosClient.patch<PortfolioProject>(
      `/portfolio/projects/${encodeURIComponent(projectId)}`,
      payload,
    );
    return data;
  },

  async deleteProject(projectId: string): Promise<void> {
    await axiosClient.delete(`/portfolio/projects/${encodeURIComponent(projectId)}`);
  },

  async updateSkills(skills: string[]): Promise<string[]> {
    const { data } = await axiosClient.put<string[]>('/portfolio/skills', { skills });
    return data;
  },

  async addLink(link: Omit<StudentLink, 'id'>): Promise<StudentLink> {
    const { data } = await axiosClient.post<StudentLink>('/portfolio/links', link);
    return data;
  },

  async uploadDocument(file: File, type: StudentDocument['type']): Promise<StudentDocument> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);
    const { data } = await axiosClient.post<StudentDocument>('/portfolio/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async downloadDocument(documentId: string): Promise<Blob> {
    const { data } = await axiosClient.get<Blob>(
      `/portfolio/documents/${encodeURIComponent(documentId)}/download`,
      { responseType: 'blob' },
    );
    return data;
  },
};
