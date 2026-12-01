import { isAxiosError } from 'axios';
import { api } from './api';

export const schedulesVisible = import.meta.env.VITE_SCHEDULES_ENABLED === 'true';

export type Shift = {
  start: string;
  end: string;
  breakStart: string | null;
  breakEnd: string | null;
};
export type CycleDay = Shift | null;

export interface ScheduleVersion {
  id: string;
  scheduleId: string;
  name: string;
  version: number;
  days: CycleDay[];
}

export interface Assignment {
  id: string;
  version: ScheduleVersion;
  startDate: string;
  endDate: string | null;
  phase: number;
}

export interface SchedulePreview {
  assignments: Assignment[];
  days: Array<{
    date: string;
    assignmentId: string | null;
    shift: CycleDay;
    excuse: 'FOLGA' | 'FERIAS' | 'RECESSO' | null;
  }>;
}

export function scheduleError(error: unknown) {
  if (isAxiosError(error) && typeof error.response?.data?.error === 'string') {
    return error.response.data.error;
  }
  return 'Não foi possível concluir a operação. Tente novamente.';
}

export const scheduleService = {
  async list() {
    const { data } = await api.get<ScheduleVersion[]>('/work-schedules');
    return data;
  },
  async save(body: { name: string; days: CycleDay[]; scheduleId?: string }) {
    const { data } = await api.post<ScheduleVersion>('/work-schedules', body);
    return data;
  },
  async preview(userId: string, from: string) {
    const { data } = await api.get<SchedulePreview>(`/work-schedules/users/${encodeURIComponent(userId)}`, {
      params: { from },
    });
    return data;
  },
  async assign(userId: string, body: { versionId: string; startDate: string; phase: number }) {
    await api.post(`/work-schedules/users/${encodeURIComponent(userId)}`, body);
  },
};
