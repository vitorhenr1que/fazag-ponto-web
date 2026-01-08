
export enum PunchType {
  ENTRY = 'ENTRY',
  BREAK_START = 'BREAK_START',
  BREAK_END = 'BREAK_END',
  EXIT = 'EXIT'
}

export interface User {
  id: string;
  nome: string;
  cpf: string;
  deviceId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Historico {
  id: string;
  userId: string;
  user?: User;
  type: PunchType;
  dataHora: string;
  protocolo: string;
  hashSha256: string;
  status: boolean;
  deviceId: string;
  createdAt: string;
}

export interface UserSummary extends User {
  totalBatidas: number;
  ultimaBatida?: string;
}

export interface DashboardStats {
  totalHoje: number;
  pendentes: number;
  funcionariosAtivos: number;
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface HistoryFilters {
  from?: string;
  to?: string;
  type?: PunchType;
  status?: boolean | 'all';
  protocolo?: string;
}
