// src/services/api.ts
import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.DEV ? '/api' : import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  withCredentials: true,
  headers: { 'X-RH-Panel': '1' },
});
import {
  ReportTimeCardsResponse,
  MonthlyAverageResponse,
  UserNote,
  NoteType
} from '../types';

export const reportsService = {
  getTimeCards: async (userId: string, start: string, end: string, schedule: boolean) => {
    const { data } = await api.get<ReportTimeCardsResponse>('/reports/timecards', {
      params: { userId, start, end, ...(schedule ? { schedule: '1' } : {}) },
    });
    return data;
  },

  download: async (format: 'xlsx' | 'pdf', userId: string, start: string, end: string, schedule: boolean, preview: boolean) => {
    const { data } = await api.get<Blob>(`/reports/timecards.${format}`, {
      responseType: 'blob',
      params: { userId, start, end, ...(schedule ? { schedule: '1' } : {}), ...(preview ? { preview: '1' } : {}) },
    });
    return data;
  },

  getMonthlyAverages: async (userId: string, year: number, month: number) => {
    const { data } = await api.get<MonthlyAverageResponse>(`/reports/users/${userId}/monthly-averages`, {
      params: { year, month }
    });
    return data;
  }
};

export const notesService = {
  list: async (userId: string, start?: string, end?: string) => {
    const { data } = await api.get<{ notes: UserNote[] }>(`/users/${userId}/notes`, {
      params: { start, end }
    });
    return data.notes;
  },

  create: async (userId: string, body: { type: NoteType; startDate: string; endDate: string; note: string }) => {
    const { data } = await api.post<UserNote>(`/users/${userId}/notes`, body);
    return data;
  },

  update: async (userId: string, noteId: string, body: Partial<UserNote>) => {
    const { data } = await api.patch<UserNote>(`/users/${userId}/notes/${noteId}`, body);
    return data;
  },

  delete: async (userId: string, noteId: string) => {
    await api.delete(`/users/${userId}/notes/${noteId}`);
  }
};
