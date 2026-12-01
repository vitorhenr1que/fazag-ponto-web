import { api } from './api';

export type RecessPeriod = {
  startDate: string;
  endDate: string;
  reason: string;
};

export type Recess = RecessPeriod & { id: string };

export const recessService = {
  async list(signal: AbortSignal) {
    const { data } = await api.get<Recess[]>('/company-recesses', { signal });
    if (!Array.isArray(data)) throw new Error('A API configurada não retornou a lista de recessos.');
    return data;
  },

  async save(period: RecessPeriod, id?: string) {
    const response = id
      ? await api.patch<Recess>(`/company-recesses/${encodeURIComponent(id)}`, period)
      : await api.post<Recess>('/company-recesses', period);
    return response.data;
  },

  async remove(id: string) {
    await api.delete(`/company-recesses/${encodeURIComponent(id)}`);
  },
};
