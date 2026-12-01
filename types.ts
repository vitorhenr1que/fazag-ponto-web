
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
  funcao?: string;
  departamento?: string;
  admissao?: string;
  pisPasep?: string;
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

export type NoteType = 'FOLGA' | 'FERIAS' | 'RECESSO' | 'OUTRO';

export interface UserNote {
  id: string;
  type: NoteType;
  startDate: string;
  endDate: string;
  note: string;
}

export interface MonthlyAverageResponse {
  userId: string;
  year: number;
  month: number;
  averages: {
    ENTRY: string | null;
    BREAK_START: string | null;
    BREAK_END: string | null;
    EXIT: string | null;
  };
  samples: {
    ENTRY: number;
    BREAK_START: number;
    BREAK_END: number;
    EXIT: number;
  };
}

export interface DayReport {
  date: string;
  punches: {
    ENTRY: string | null;
    BREAK_START: string | null;
    BREAK_END: string | null;
    EXIT: string | null;
  };
  workedMinutes: number;
  workedLabel: string;
  expectedMinutes?: number;
  expectedLabel?: string;
  status: 'OK' | 'INCOMPLETE' | 'INCOMPLETO' | 'JUSTIFICADO' | 'FOLGA' | 'FALTA' | 'PREVISTO' | 'EM_ANDAMENTO' | 'REVISAR';
  observation: string | null;
}

export interface ReportTimeCardsResponse {
  user: {
    id: string;
    nome: string;
    cpf: string;
  };
  range: {
    start: string;
    end: string;
  };
  days: DayReport[];
  totals: {
    workedMinutes: number;
    workedLabel: string;
    incompleteDays: number;
    expectedLabel?: string;
    absentDays?: number;
    reviewDays?: number;
  };
}
