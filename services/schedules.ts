import { isAxiosError } from 'axios';
import { api } from './api';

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
  if (isAxiosError(error) && !error.response) return 'Não foi possível conectar à API configurada neste painel.';
  return error instanceof Error && !isAxiosError(error)
    ? error.message
    : 'Não foi possível concluir a operação. Tente novamente.';
}

export const scheduleService = {
  async list(signal?: AbortSignal) {
    const { data } = await api.get<ScheduleVersion[]>('/work-schedules', { signal });
    if (!Array.isArray(data)) throw new Error('A API configurada não retornou a lista de escalas.');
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
  async cancelAssignment(userId: string, assignment: Assignment, mode: 'scheduled' | 'current') {
    await api.delete(`/work-schedules/users/${encodeURIComponent(userId)}/assignments/${encodeURIComponent(assignment.id)}`, {
      params: { mode, versionId: assignment.version.id },
    });
  },
};
