// src/services/api.ts
import axios from "axios";

export const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}`,
  timeout: 15000,
});

// Opcional: interceptor simples pra depurar erros
api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Se quiser logar mais detalhes:
    // console.log("API ERROR:", err?.response?.data || err.message);
    return Promise.reject(err);
  }
);

import {
  ReportTimeCardsResponse,
  MonthlyAverageResponse,
  UserNote,
  NoteType
} from '../types';

export const reportsService = {
  getTimeCards: async (userId: string, start: string, end: string) => {
    const { data } = await api.get<ReportTimeCardsResponse>('/reports/timecards', {
      params: { userId, start, end }
    });
    return data;
  },

  getStatsReportUrl: (userId: string, start: string, end: string) => {
    // Construct the URL manually so we can use window.open or <a> tag
    const baseUrl = api.defaults.baseURL || '';
    const params = new URLSearchParams({
      userId,
      start,
      end
    });
    return `${baseUrl}/reports/timecards.xlsx?${params.toString()}`;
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
