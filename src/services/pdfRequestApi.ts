import { axiosClient } from './axiosClient';

export interface StageRequestPdfPayload {
  studentName: string;
  matricule: string;
  school: string;
  fieldOfStudy: string;
  level: string;
  email: string;
  phone: string;
  companyName: string;
  recipientTitle: string;
  companyCity: string;
  subject: string;
  internshipTitle: string;
  duration: string;
  startDate: string;
  bodyMessage: string;
}

export const pdfRequestApi = {
  async generateStageLetterPdf(payload: StageRequestPdfPayload): Promise<Blob> {
    const { data } = await axiosClient.post<Blob>('/stage-requests/pdf', payload, {
      responseType: 'blob',
    });
    return data;
  },
};
