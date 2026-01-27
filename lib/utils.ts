
import { PunchType } from '../types';

export const formatCPF = (cpf: string) => {
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
};

const TIMEZONE = 'America/Bahia';

// Utilitários para formatar datas e horas no fuso da Bahia de forma consistente e ignorando o fuso da máquina
const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: TIMEZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const timeFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

export const formatDate = (date: string | Date | null | undefined) => {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return String(date);
  return dateFormatter.format(d);
};

export const formatTime = (date: string | Date | null | undefined) => {
  if (!date) return '';

  // Se for apenas HH:mm ou HH:mm:ss, retornar direto para evitar conversão
  if (typeof date === 'string' && /^\d{2}:\d{2}(:\d{2})?$/.test(date)) {
    return date.slice(0, 5);
  }

  let d = typeof date === 'string' ? new Date(date) : date;

  // Se a string não contiver fuso horário (ex: "2026-01-19T08:00:00"), 
  // assumimos que é UTC para forçar a conversão pelo timeZone: TIMEZONE
  if (typeof date === 'string' && !date.includes('Z') && !/[+-]\d{2}:\d{2}$/.test(date)) {
    d = new Date(date + 'Z');
  }

  if (isNaN(d.getTime())) return String(date);

  const parts = timeFormatter.formatToParts(d);
  const hour = parts.find(p => p.type === 'hour')?.value || '00';
  const minute = parts.find(p => p.type === 'minute')?.value || '00';
  return `${hour}:${minute}`;
};

export const formatDateBR = (date: string | Date) => {
  return `${formatDate(date)} ${formatTime(date)}`;
};

/**
 * Converte um valor de input datetime-local (YYYY-MM-DDTHH:mm) 
 * para uma string com offset fixo de Brasília (-03:00).
 * Isso garante que o backend receba o horário exato digitado, independente da máquina.
 */
export const formatToBackendISO = (localDateTime: string) => {
  if (!localDateTime) return '';
  // Se já tiver offset ou Z, não mexe
  if (localDateTime.includes('Z') || /[+-]\d{2}:\d{2}$/.test(localDateTime)) {
    return localDateTime;
  }
  // Se for apenas data YYYY-MM-DD, assume início do dia local
  if (localDateTime.length === 10) {
    return `${localDateTime}T00:00:00-03:00`;
  }
  return `${localDateTime}:00-03:00`;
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
