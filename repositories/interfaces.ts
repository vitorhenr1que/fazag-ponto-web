
import { 
  User, 
  Historico, 
  UserSummary, 
  DashboardStats, 
  PaginationParams, 
  HistoryFilters,
  PunchType
} from '../types';

export interface IUserRepository {
  list(search?: string, pagination?: PaginationParams): Promise<{ users: UserSummary[], total: number }>;
  getById(id: string): Promise<User | null>;
  // Métodos adicionados para Gerenciamento
  create(data: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User>;
  update(id: string, data: Partial<Omit<User, 'id' | 'createdAt' | 'updatedAt'>>): Promise<User>;
}

export interface IHistoricoRepository {
  listByUser(userId: string, filters: HistoryFilters, pagination: PaginationParams): Promise<{ history: Historico[], total: number }>;
  listRecent(limit: number): Promise<Historico[]>;
  listPending(pagination: PaginationParams): Promise<{ history: Historico[], total: number }>;
  deletePunch(userId: string, punchId: string): Promise<void>;
  createManual(data: { 
    userId: string, 
    type: PunchType, 
    dataHora: string, 
    deviceId: string, 
    status: boolean 
  }): Promise<Historico>;
  updateStatus(id: string, status: boolean): Promise<Historico>;
  getDashboardStats(): Promise<DashboardStats>;
  checkDuplicate(userId: string, type: PunchType, dataHora: string): Promise<boolean>;
}
