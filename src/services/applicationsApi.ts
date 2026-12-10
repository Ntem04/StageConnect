import { axiosClient } from './axiosClient';
import type { Application, CreateApplicationPayload } from '../types/application';

export const applicationsApi = {
  async list(): Promise<Application[]> {
    const { data } = await axiosClient.get<Application[]>('/applications');
    return data;
  },

  async create(payload: CreateApplicationPayload): Promise<Application> {
    const { data } = await axiosClient.post<Application>('/applications', payload);
    return data;
  },

  async withdraw(applicationId: string): Promise<void> {
    await axiosClient.delete(`/applications/${encodeURIComponent(applicationId)}`);
  },

  async downloadReceiptPdf(applicationId: string): Promise<Blob> {
    const { data } = await axiosClient.get<Blob>(
      `/applications/${encodeURIComponent(applicationId)}/pdf`,
      { responseType: 'blob' },
    );
    return data;
  },
};
