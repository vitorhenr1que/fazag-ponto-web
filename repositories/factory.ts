import { MockUserRepository, MockHistoricoRepository } from "./mock-repository";
import {
  PrismaUserRepository,
  PrismaHistoricoRepository,
} from "./prisma-repository";
import { IUserRepository, IHistoricoRepository } from "./interfaces";

/**
 * CONTROLE DE AMBIENTE
 * useApi = true  -> usa Express + Prisma
 * useApi = false -> usa Mock (somente desenvolvimento offline)
 */
const useApi = true;

// ---------- USERS ----------
export const userRepository: IUserRepository = useApi
  ? new PrismaUserRepository()
  : new MockUserRepository();

// ---------- HISTÓRICO ----------
export const historicoRepository: IHistoricoRepository = useApi
  ? new PrismaHistoricoRepository()
  : new MockHistoricoRepository();
