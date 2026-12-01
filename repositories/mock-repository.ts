
import { 
  User, 
  Historico, 
  UserSummary, 
  DashboardStats, 
  PaginationParams, 
  HistoryFilters,
  PunchType 
} from '../types';
import { IUserRepository, IHistoricoRepository } from './interfaces';
import { generateProtocol, generateHash } from '../lib/utils';

// Mock Data Storage
let _users: User[] = [];
let _history: Historico[] = [];

// Data Generation Logic
const initializeMockData = () => {
  const users: User[] = [
    { id: 'u1', nome: 'Ana Silva', cpf: '12345678901', deviceId: 'DEV-ANA-001', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: 'u2', nome: 'Bruno Oliveira', cpf: '23456789012', deviceId: 'DEV-BRUNO-002', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: 'u3', nome: 'Carla Santos', cpf: '34567890123', deviceId: 'DEV-CARLA-003', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: 'u4', nome: 'Diego Souza', cpf: '45678901234', deviceId: 'DEV-DIEGO-004', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: 'u5', nome: 'Elena Martins', cpf: '56789012345', deviceId: 'DEV-ELENA-005', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: 'u6', nome: 'Fábio Lima', cpf: '67890123456', deviceId: 'DEV-FABIO-006', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: 'u7', nome: 'Gisele Costa', cpf: '78901234567', deviceId: 'DEV-GISELE-007', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: 'u8', nome: 'Hugo Ramos', cpf: '89012345678', deviceId: 'DEV-HUGO-008', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  ];

  const history: Historico[] = [];
  const types = [PunchType.ENTRY, PunchType.BREAK_START, PunchType.BREAK_END, PunchType.EXIT];
  
  // Generate 200 records over 30 days
  for (let i = 0; i < 200; i++) {
    const user = users[Math.floor(Math.random() * users.length)];
    const dayOffset = Math.floor(Math.random() * 30);
    const date = new Date();
    date.setDate(date.getDate() - dayOffset);
    date.setHours(8 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 60));
    
    const type = types[Math.floor(Math.random() * types.length)];
    const id = `h-${i}`;
    const proto = `AUTO-${Date.now()}-${i}`;

    history.push({
      id,
      userId: user.id,
      type,
      dataHora: date.toISOString(),
      protocolo: proto,
      hashSha256: 'mock-hash-' + i,
      status: Math.random() > 0.3,
      deviceId: user.deviceId,
      createdAt: date.toISOString()
    });
  }

  _users = users;
  _history = history.sort((a, b) => new Date(b.dataHora).getTime() - new Date(a.dataHora).getTime());
};

initializeMockData();

export class MockUserRepository implements IUserRepository {
  async list(search?: string, pagination?: PaginationParams): Promise<{ users: UserSummary[], total: number }> {
    let filtered = [..._users];
    if (search) {
      const s = search.toLowerCase();
      filtered = filtered.filter(u => u.nome.toLowerCase().includes(s) || u.cpf.includes(s) || u.deviceId.toLowerCase().includes(s));
    }

    const summaries: UserSummary[] = filtered.map(u => {
      const userHistory = _history.filter(h => h.userId === u.id);
      return {
        ...u,
        totalBatidas: userHistory.length,
        ultimaBatida: userHistory[0]?.dataHora
      };
    });

    const start = ((pagination?.page || 1) - 1) * (pagination?.limit || 10);
    const end = start + (pagination?.limit || 10);

    return {
      users: summaries.slice(start, end),
      total: summaries.length
    };
  }

  async getById(id: string): Promise<User | null> {
    return _users.find(u => u.id === id) || null;
  }

  async create(data: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
    const newUser: User = {
      id: `u-${Date.now()}`,
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    _users.unshift(newUser);
    return newUser;
  }

  async update(id: string, data: Partial<Omit<User, 'id' | 'createdAt' | 'updatedAt'>>): Promise<User> {
    const index = _users.findIndex(u => u.id === id);
    if (index === -1) throw new Error('Usuário não encontrado');
    
    _users[index] = {
      ..._users[index],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    return _users[index];
  }
}

export class MockHistoricoRepository implements IHistoricoRepository {
  async deletePunch(userId: string, punchId: string): Promise<void> {
    const index = _history.findIndex(punch => punch.id === punchId && punch.userId === userId);
    if (index >= 0) _history.splice(index, 1);
  }

  async listByUser(userId: string, filters: HistoryFilters, pagination: PaginationParams): Promise<{ history: Historico[], total: number }> {
    let filtered = _history.filter(h => h.userId === userId);

    if (filters.from) {
      filtered = filtered.filter(h => new Date(h.dataHora) >= new Date(filters.from!));
    }
    if (filters.to) {
      filtered = filtered.filter(h => new Date(h.dataHora) <= new Date(filters.to!));
    }
    if (filters.type) {
      filtered = filtered.filter(h => h.type === filters.type);
    }
    if (filters.status !== undefined && filters.status !== 'all') {
      filtered = filtered.filter(h => h.status === filters.status);
    }
    if (filters.protocolo) {
      filtered = filtered.filter(h => h.protocolo.includes(filters.protocolo!));
    }

    const start = (pagination.page - 1) * pagination.limit;
    const end = start + pagination.limit;

    return {
      history: filtered.slice(start, end),
      total: filtered.length
    };
  }

  async listRecent(limit: number): Promise<Historico[]> {
    return _history.slice(0, limit).map(h => ({
      ...h,
      user: _users.find(u => u.id === h.userId)
    }));
  }

  async listPending(pagination: PaginationParams): Promise<{ history: Historico[], total: number }> {
    const pending = _history.filter(h => !h.status);
    const start = (pagination.page - 1) * pagination.limit;
    const end = start + pagination.limit;

    return {
      history: pending.slice(start, end).map(h => ({
        ...h,
        user: _users.find(u => u.id === h.userId)
      })),
      total: pending.length
    };
  }

  async createManual(data: { userId: string, type: PunchType, dataHora: string, deviceId: string, status: boolean }): Promise<Historico> {
    const protocolo = generateProtocol();
    const hashInput = `${data.userId}${data.type}${data.dataHora}${protocolo}${data.deviceId}`;
    const hash = await generateHash(hashInput);

    const newPunch: Historico = {
      id: `h-manual-${Date.now()}`,
      ...data,
      protocolo,
      hashSha256: hash,
      createdAt: new Date().toISOString()
    };

    _history.unshift(newPunch);
    return newPunch;
  }

  async updateStatus(id: string, status: boolean): Promise<Historico> {
    const index = _history.findIndex(h => h.id === id);
    if (index === -1) throw new Error('Batida não encontrada');
    _history[index].status = status;
    return _history[index];
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const totalHoje = _history.filter(h => new Date(h.dataHora) >= today).length;
    const pendentes = _history.filter(h => !h.status).length;
    const funcionariosAtivos = _users.length;

    return { totalHoje, pendentes, funcionariosAtivos };
  }

  async checkDuplicate(userId: string, type: PunchType, dataHora: string): Promise<boolean> {
    const date = new Date(dataHora);
    return _history.some(h => {
      const hDate = new Date(h.dataHora);
      return h.userId === userId && 
             h.type === type && 
             hDate.getFullYear() === date.getFullYear() &&
             hDate.getMonth() === date.getMonth() &&
             hDate.getDate() === date.getDate() &&
             hDate.getHours() === date.getHours() &&
             hDate.getMinutes() === date.getMinutes();
    });
  }
}
