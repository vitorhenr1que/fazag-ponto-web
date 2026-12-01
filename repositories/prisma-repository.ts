// ./repositories/prisma-repository.ts
import {
  User,
  UserSummary,
  Historico,
  DashboardStats,
  PaginationParams,
  HistoryFilters,
  PunchType,
} from "../types";
import { IUserRepository, IHistoricoRepository } from "./interfaces";
import { api } from "../services/api";

/**
 * =========================
 * USERS (PRODUÇÃO)
 * =========================
 */

type GetUserResponse = { user: User | null };
type CreateUserResponse = { user: User };
type UpdateUserResponse = { user: User };

export class PrismaUserRepository implements IUserRepository {
  async list(
    search?: string,
    pagination?: PaginationParams
  ): Promise<{ users: UserSummary[]; total: number }> {
    const page = pagination?.page ?? 1;
    const perPage = pagination?.limit ?? 10;

    const { data } = await api.get<any>("/users", {
      params: {
        search: search?.trim() || undefined,
        page,
        perPage,
      },
    });

    // Caso 1: backend já retorna { users, total }
    if (data && Array.isArray(data.users)) {
      return {
        users: data.users as UserSummary[],
        total: typeof data.total === "number" ? data.total : data.users.length,
      };
    }

    // Caso 2: backend retorna array puro
    if (Array.isArray(data)) {
      return {
        users: data as UserSummary[],
        total: data.length,
      };
    }

    // Caso 3: qualquer coisa inesperada
    return { users: [], total: 0 };
  }

  async getById(id: string): Promise<User | null> {
    const { data } = await api.get<GetUserResponse>(`/users/${id}`);
    return data.user ?? null;
  }

  async create(
    payload: Omit<User, "id" | "createdAt" | "updatedAt">
  ): Promise<User> {
    const { data } = await api.post<CreateUserResponse>("/users", payload);
    return data.user;
  }

  async update(
    id: string,
    payload: Partial<Omit<User, "id" | "createdAt" | "updatedAt">>
  ): Promise<User> {
    const { data } = await api.patch<UpdateUserResponse>(`/users/${id}`, payload);
    return data.user;
  }
}

/**
 * =========================
 * HISTÓRICO (PRODUÇÃO)
 * =========================
 *
 * Compatível com:
 * - UserDetail.tsx (listByUser + createManual + checkDuplicate)
 * - Dashboard.tsx (getDashboardStats + listRecent)
 *
 * Backend esperado:
 * - GET  /history/:userId              -> { historicos: Historico[] }
 * - GET  /history/recent?limit=10      -> { history: Historico[] }   (com user incluído)
 * - GET  /dashboard/stats              -> DashboardStats
 * - POST /punch-manual                 -> { historico: Historico }   (para inserção manual)
 */

type HistoryByUserApiResponse = { historicos: Historico[] };

export class PrismaHistoricoRepository implements IHistoricoRepository {
  async deletePunch(userId: string, punchId: string): Promise<void> {
    const response = await api.delete(`/users/${encodeURIComponent(userId)}/punches/${encodeURIComponent(punchId)}`);
    if (response.status !== 204) throw new Error('A API não confirmou a exclusão da batida.');
  }

  async listByUser(
    userId: string,
    filters: HistoryFilters,
    pagination: PaginationParams
  ): Promise<{ history: Historico[]; total: number }> {
    const { data } = await api.get<HistoryByUserApiResponse>(`/history/${userId}`);

    let filtered = Array.isArray(data?.historicos) ? data.historicos : [];

    // -------- filtros (mesma lógica do MockHistoricoRepository) --------
    if (filters?.from) {
      filtered = filtered.filter(
        (h) => new Date(h.dataHora) >= new Date(filters.from!)
      );
    }
    if (filters?.to) {
      filtered = filtered.filter(
        (h) => new Date(h.dataHora) <= new Date(filters.to!)
      );
    }
    if (filters?.type) {
      filtered = filtered.filter((h) => h.type === filters.type);
    }
    if (filters?.status !== undefined && filters.status !== "all") {
      filtered = filtered.filter((h) => h.status === filters.status);
    }
    if (filters?.protocolo) {
      filtered = filtered.filter((h) =>
        (h.protocolo ?? "").includes(filters.protocolo!)
      );
    }

    // -------- ordenação (mais recente primeiro) --------
    filtered = filtered.sort(
      (a, b) => new Date(b.dataHora).getTime() - new Date(a.dataHora).getTime()
    );

    // -------- paginação --------
    const page = pagination?.page ?? 1;
    const limit = pagination?.limit ?? 10;

    const start = (page - 1) * limit;
    const end = start + limit;

    return {
      history: filtered.slice(start, end),
      total: filtered.length,
    };
  }

  /**
   * Dashboard: histórico recente
   * Requer backend: GET /history/recent?limit=10 -> { history: [...] } (com user incluído)
   */
  async listRecent(limit: number): Promise<Historico[]> {
    const { data } = await api.get<{ history: Historico[] }>("/history/recent", {
      params: { limit },
    });

    return Array.isArray(data?.history) ? data.history : [];
  }

  /**
   * Dashboard: estatísticas
   * Requer backend: GET /dashboard/stats -> { totalHoje, pendentes, funcionariosAtivos }
   */
  async getDashboardStats(): Promise<DashboardStats> {
    const { data } = await api.get<DashboardStats>("/dashboard/stats");
    return data;
  }

  /**
   * Pendentes (opcional / futuro)
   * Se você quiser, crie endpoint: GET /history/pending?page=&limit=
   */
  async listPending(
    pagination: PaginationParams
  ): Promise<{ history: Historico[]; total: number }> {
    const page = pagination?.page ?? 1;
    const limit = pagination?.limit ?? 10;

    const { data } = await api.get<{ history: Historico[]; total: number }>(
      "/history/pending",
      { params: { page, limit } }
    );

    return {
      history: Array.isArray(data?.history) ? data.history : [],
      total: typeof data?.total === "number" ? data.total : 0,
    };
  }

  /**
   * Criação manual (usada no modal Inserir Manual)
   * Requer backend: POST /punch-manual -> { historico }
   */
  async createManual(data: {
    userId: string;
    type: PunchType;
    dataHora: string;
    deviceId: string;
    status: boolean;
  }): Promise<Historico> {
    const res = await api.post<{ historico: Historico }>("/punch-manual", data);
    return res.data.historico;
  }

  /**
   * Atualizar status (opcional / futuro)
   * Se você quiser, crie endpoint: PATCH /history/:id/status { status }
   */
  async updateStatus(_id: string, _status: boolean): Promise<Historico> {
    throw new Error("Endpoint não implementado no backend");
  }

  /**
   * Verifica duplicidade (mesma batida no mesmo minuto)
   */
  async checkDuplicate(
    userId: string,
    type: PunchType,
    dataHora: string
  ): Promise<boolean> {
    const { data } = await api.get<HistoryByUserApiResponse>(`/history/${userId}`);
    const items = Array.isArray(data?.historicos) ? data.historicos : [];

    const date = new Date(dataHora);

    return items.some((h) => {
      const hDate = new Date(h.dataHora);
      return (
        h.userId === userId &&
        h.type === type &&
        hDate.getFullYear() === date.getFullYear() &&
        hDate.getMonth() === date.getMonth() &&
        hDate.getDate() === date.getDate() &&
        hDate.getHours() === date.getHours() &&
        hDate.getMinutes() === date.getMinutes()
      );
    });
  }
}
