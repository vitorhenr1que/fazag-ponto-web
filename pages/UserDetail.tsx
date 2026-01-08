
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { userRepository, historicoRepository } from '../repositories/factory';
import { User, Historico, PunchType, HistoryFilters } from '../types';
import { formatCPF, formatDateBR, getPunchTypeName } from '../lib/utils';
import CalendarView from '../components/CalendarView';

const UserDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [user, setUser] = useState<User | null>(null);
  const [history, setHistory] = useState<Historico[]>([]);
  const [fullHistory, setFullHistory] = useState<Historico[]>([]); // For calendar dots
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 10;

  // Selection state
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  // Form State
  const [formType, setFormType] = useState<PunchType>(PunchType.ENTRY);
  const [formDataHora, setFormDataHora] = useState('');
  const [formStatus, setFormStatus] = useState(false);
  const [formError, setFormError] = useState('');

  // Filters
  const [filters, setFilters] = useState<HistoryFilters>({
    status: 'all',
    type: undefined
  });

  const fetchUser = async () => {
    if (!id) return;
    const u = await userRepository.getById(id);
    setUser(u);
  };

  const fetchFullHistoryForCalendar = async () => {
    if (!id) return;
    // Simple way to get all for markers: fetch without pagination or high limit
    const result = await historicoRepository.listByUser(id, {}, { page: 1, limit: 1000 });
    setFullHistory(result.history);
  };

  const fetchHistory = async () => {
    if (!id) return;
    setLoading(true);
    
    const combinedFilters = { ...filters };
    if (selectedDate) {
      const startOfDay = new Date(selectedDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(selectedDate);
      endOfDay.setHours(23, 59, 59, 999);
      combinedFilters.from = startOfDay.toISOString();
      combinedFilters.to = endOfDay.toISOString();
    }

    const result = await historicoRepository.listByUser(id, combinedFilters, { page, limit });
    setHistory(result.history);
    setTotal(result.total);
    setLoading(false);
  };

  useEffect(() => {
    fetchUser();
    fetchFullHistoryForCalendar();
  }, [id]);

  useEffect(() => {
    fetchHistory();
  }, [id, page, filters, selectedDate]);

  const handleManualEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !user) return;
    setFormError('');

    const isDup = await historicoRepository.checkDuplicate(id, formType, formDataHora);
    if (isDup) {
      if (!confirm('Já existe uma batida desse tipo para este funcionário no mesmo horário. Deseja prosseguir mesmo assim?')) {
        return;
      }
    }

    try {
      await historicoRepository.createManual({
        userId: id,
        type: formType,
        dataHora: new Date(formDataHora).toISOString(),
        deviceId: user.deviceId,
        status: formStatus
      });
      setIsModalOpen(false);
      fetchHistory();
      fetchFullHistoryForCalendar();
    } catch (err) {
      setFormError('Erro ao salvar batida manual.');
    }
  };

  if (!user && !loading) return <div className="p-8 text-center text-slate-500">Funcionário não encontrado.</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/users" className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"/></svg>
        </Link>
        <div>
          <h2 className="text-2xl font-bold text-slate-800">{user?.nome}</h2>
          <p className="text-slate-500">CPF: {user ? formatCPF(user.cpf) : ''} • Device: {user?.deviceId}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Calendar and Stats */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
              Filtrar por Calendário
            </h3>
            <CalendarView 
              selectedDate={selectedDate || new Date()} 
              onSelectDate={(d) => {
                // Toggle selection
                if (selectedDate && d.toDateString() === selectedDate.toDateString()) {
                  setSelectedDate(null);
                } else {
                  setSelectedDate(d);
                }
                setPage(1);
              }}
              entries={fullHistory}
            />
            {selectedDate && (
              <button 
                onClick={() => setSelectedDate(null)}
                className="w-full mt-4 py-2 text-sm font-semibold text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-50 transition-colors"
              >
                Limpar seleção de data
              </button>
            )}
          </div>

          <div className="bg-blue-600 rounded-2xl p-6 text-white shadow-lg shadow-blue-500/20">
            <p className="text-blue-100 text-sm font-medium">Resumo do Período</p>
            <p className="text-3xl font-bold mt-1">{total} Batidas</p>
            <div className="mt-4 pt-4 border-t border-blue-500/30 flex justify-between items-center">
              <span className="text-sm text-blue-100 italic">Filtrando por: {selectedDate ? selectedDate.toLocaleDateString('pt-BR') : 'Histórico Total'}</span>
            </div>
          </div>
        </div>

        {/* Right Column: History Table */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex flex-wrap gap-4 items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex gap-3">
              <select 
                className="text-sm border border-slate-200 rounded-xl px-4 py-2 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-100"
                value={filters.type || ''}
                onChange={(e) => setFilters(f => ({ ...f, type: e.target.value as PunchType || undefined }))}
              >
                <option value="">Todos os Tipos</option>
                <option value={PunchType.ENTRY}>Entrada</option>
                <option value={PunchType.BREAK_START}>Início Intervalo</option>
                <option value={PunchType.BREAK_END}>Fim Intervalo</option>
                <option value={PunchType.EXIT}>Saída</option>
              </select>

              <select 
                className="text-sm border border-slate-200 rounded-xl px-4 py-2 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-100"
                value={filters.status === undefined ? 'all' : filters.status.toString()}
                onChange={(e) => setFilters(f => ({ ...f, status: e.target.value === 'all' ? 'all' : e.target.value === 'true' }))}
              >
                <option value="all">Status (Todos)</option>
                <option value="true">Validadas</option>
                <option value="false">Não Validadas</option>
              </select>
            </div>

            <button 
              onClick={() => setIsModalOpen(true)}
              className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 active:scale-[0.98]"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/></svg>
              Inserir Manual
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-[10px] uppercase text-slate-400 font-bold">
                  <tr>
                    <th className="px-6 py-4">Data/Hora</th>
                    <th className="px-6 py-4">Tipo</th>
                    <th className="px-6 py-4">Protocolo</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="px-6 py-5" colSpan={4}><div className="h-4 bg-slate-50 rounded w-full"></div></td>
                      </tr>
                    ))
                  ) : history.length > 0 ? (
                    history.map((h) => (
                      <tr key={h.id} className="hover:bg-slate-50 transition-colors group">
                        <td className="px-6 py-4 font-semibold text-slate-700">{formatDateBR(h.dataHora)}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${
                            h.type === 'ENTRY' ? 'bg-emerald-100 text-emerald-700' :
                            h.type === 'EXIT' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
                          }`}>
                            {getPunchTypeName(h.type)}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs text-slate-400 group-hover:text-slate-600">{h.protocolo}</td>
                        <td className="px-6 py-4">
                          {h.status ? (
                            <span className="inline-flex items-center text-emerald-600 font-bold text-xs gap-1.5">
                              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                              Validada
                            </span>
                          ) : (
                            <span className="inline-flex items-center text-slate-400 font-bold text-xs gap-1.5">
                              <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>
                              Não Validada
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-6 py-20 text-center">
                        <div className="flex flex-col items-center gap-3 text-slate-300">
                          <svg className="w-12 h-12 opacity-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/></svg>
                          <p className="font-medium">Nenhum registro encontrado para este filtro.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-between items-center px-4">
            <p className="text-xs font-semibold text-slate-400">Total de {total} registros</p>
            <div className="flex gap-2">
              <button 
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold disabled:opacity-30 hover:bg-slate-50 transition-all active:scale-[0.98]"
              >
                Anterior
              </button>
              <button 
                disabled={page * limit >= total}
                onClick={() => setPage(p => p + 1)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold disabled:opacity-30 hover:bg-slate-50 transition-all active:scale-[0.98]"
              >
                Próximo
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Manual Entry Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Inserção Manual</h3>
                  <p className="text-xs text-slate-500">Correção administrativa</p>
                </div>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
            
            <form onSubmit={handleManualEntry} className="p-8 space-y-5">
              {formError && <div className="p-3 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-100">{formError}</div>}
              
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tipo de Batida</label>
                <select 
                  required
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 focus:ring-2 focus:ring-blue-100 focus:border-blue-500 focus:outline-none transition-all font-medium"
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as PunchType)}
                >
                  <option value={PunchType.ENTRY}>Entrada</option>
                  <option value={PunchType.BREAK_START}>Início Intervalo</option>
                  <option value={PunchType.BREAK_END}>Fim Intervalo</option>
                  <option value={PunchType.EXIT}>Saída</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Data e Hora</label>
                <input 
                  type="datetime-local"
                  required
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 focus:ring-2 focus:ring-blue-100 focus:border-blue-500 focus:outline-none transition-all font-medium"
                  value={formDataHora}
                  onChange={(e) => setFormDataHora(e.target.value)}
                />
              </div>

              <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <input 
                  type="checkbox"
                  id="mark-validated"
                  className="w-5 h-5 text-blue-600 rounded-lg border-slate-300 focus:ring-blue-500"
                  checked={formStatus}
                  onChange={(e) => setFormStatus(e.target.checked)}
                />
                <label htmlFor="mark-validated" className="text-sm font-semibold text-slate-700 select-none">Marcar como validado automaticamente</label>
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-3 rounded-2xl bg-blue-600 text-white font-bold hover:bg-blue-700 shadow-xl shadow-blue-500/20 active:scale-[0.98] transition-all"
                >
                  Confirmar Inserção
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDetail;
