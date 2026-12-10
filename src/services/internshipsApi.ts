import { axiosClient } from './axiosClient';
import type { InternshipFilters, InternshipOffer } from '../types/internship';

export const internshipsApi = {
  async list(filters?: Partial<InternshipFilters>): Promise<InternshipOffer[]> {
    const { data } = await axiosClient.get<InternshipOffer[]>('/internships', {
      params: filters,
    });
    return data;
  },

  async getById(id: string): Promise<InternshipOffer> {
    const { data } = await axiosClient.get<InternshipOffer>(`/internships/${encodeURIComponent(id)}`);
    return data;
  },
};
