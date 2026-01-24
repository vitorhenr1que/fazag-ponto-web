
import { PunchType } from '../types';

export const formatCPF = (cpf: string) => {
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
};

export const formatDateBR = (date: string | Date) => {
  const d = typeof date === 'string' ? new Date(date.includes('T') ? date : date + 'T12:00:00') : date;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(d);
};

export const parseDateNoTimezone = (dateStr: string) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const getPunchTypeName = (type: PunchType) => {
  const map = {
    [PunchType.ENTRY]: 'Entrada',
    [PunchType.BREAK_START]: 'Início Intervalo',
    [PunchType.BREAK_END]: 'Fim Intervalo',
    [PunchType.EXIT]: 'Saída'
  };
  return map[type];
};

export const generateProtocol = () => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `RH-${timestamp}-${random}`;
};

export const generateHash = async (data: string) => {
  const msgBuffer = new TextEncoder().encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};
