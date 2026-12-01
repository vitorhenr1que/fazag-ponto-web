
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { userRepository, historicoRepository } from '../repositories/factory';
import { reportsService, notesService } from '../services/api';
import { User, Historico, PunchType, HistoryFilters, MonthlyAverageResponse, UserNote, NoteType } from '../types';
import { formatCPF, formatDateBR, getPunchTypeName, formatToBackendISO, formatDate, formatTime } from '../lib/utils';


import CalendarView from '../components/CalendarView';
import UserSchedulePanel from '../components/UserSchedulePanel';
import { Loader2, Trash2 } from 'lucide-react';


function UserDetailContent({ id }: { id?: string }) {
  const [user, setUser] = useState<User | null>(null);
  const [history, setHistory] = useState<Historico[]>([]);
  const [fullHistory, setFullHistory] = useState<Historico[]>([]); // For calendar dots
  const [loading, setLoading] = useState(true);
  const [historyRevision, setHistoryRevision] = useState(0);
  const [historyError, setHistoryError] = useState('');
  const [deletingPunch, setDeletingPunch] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleteNotice, setDeleteNotice] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [actualYear, setActualYear] = useState<Number>()
  const limit = 10;

  // Selection state
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  // Form State
  const [formType, setFormType] = useState<PunchType>(PunchType.ENTRY);
  const [formDataHora, setFormDataHora] = useState('');
  const [formStatus, setFormStatus] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSavingManual, setIsSavingManual] = useState(false);


  // Filters
  const [filters, setFilters] = useState<HistoryFilters>({
    status: 'all',
    type: undefined
  });

  // Monthly Averages
  const [avgYear, setAvgYear] = useState(new Date().getFullYear());
  const [avgMonth, setAvgMonth] = useState(new Date().getMonth() + 1);
  const [averages, setAverages] = useState<MonthlyAverageResponse | null>(null);

  // Notes
  const [notes, setNotes] = useState<UserNote[]>([]);
  const [notesStart, setNotesStart] = useState(() => {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), 1);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${d.getFullYear()}-${month}-${day}`;
  });
  const [notesEnd, setNotesEnd] = useState(() => {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${d.getFullYear()}-${month}-${day}`;
  });

  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [noteForm, setNoteForm] = useState<{ type: NoteType, startDate: string, endDate: string, note: string }>({
    type: 'FOLGA', startDate: '', endDate: '', note: ''
  });
  const [notesFilterMode, setNotesFilterMode] = useState<'PERIOD' | 'TYPE'>('PERIOD');
  const [notesTypeFilter, setNotesTypeFilter] = useState<NoteType | 'ALL'>('ALL');
  const [noteFormError, setNoteFormError] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  const fetchUser = async () => {
    if (!id) return;
    const u = await userRepository.getById(id);
    setUser(u);
  };

  useEffect(() => {
    fetchUser();
    setActualYear(new Date().getFullYear());
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    historicoRepository.listByUser(id, {}, { page: 1, limit: 1000 })
      .then(result => { if (active) setFullHistory(result.history); })
      .catch(console.error);
    return () => { active = false; };
  }, [id, historyRevision]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setHistoryError('');

    const combinedFilters = { ...filters };
    if (selectedDate) {
      const startOfDay = new Date(selectedDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(selectedDate);
      endOfDay.setHours(23, 59, 59, 999);

      // Enviamos apenas a parte da data ou garantimos o offset local para não deslocar
      combinedFilters.from = formatToBackendISO(startOfDay.toISOString().slice(0, 16));
      combinedFilters.to = formatToBackendISO(endOfDay.toISOString().slice(0, 16));
    }

    historicoRepository.listByUser(id, combinedFilters, { page, limit })
      .then(result => {
        if (!active) return;
        const lastPage = Math.max(1, Math.ceil(result.total / limit));
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setHistory(result.history);
        setTotal(result.total);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setHistoryError('Não foi possível atualizar o histórico de batidas.');
        setLoading(false);
      });
    return () => { active = false; };
  }, [id, page, filters, selectedDate, historyRevision]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    reportsService.getMonthlyAverages(id, avgYear, avgMonth)
      .then(result => { if (active) setAverages(result); })
      .catch(console.error);
    return () => { active = false; };
  }, [id, avgYear, avgMonth, historyRevision]);

  useEffect(() => {
    if (!id) return;

    if (notesFilterMode === 'PERIOD') {
      const startISO = new Date(notesStart + 'T00:00:00').toISOString();
      const endISO = new Date(notesEnd + 'T23:59:59').toISOString();
      notesService.list(id, startISO, endISO).then(setNotes).catch(console.error);
    } else {
      // Type mode: fetch all, then filter locally
      notesService.list(id).then((allNotes) => {
        if (notesTypeFilter === 'ALL') {
          setNotes(allNotes);
        } else {
          setNotes(allNotes.filter(n => n.type === notesTypeFilter));
        }
      }).catch(console.error);
    }
  }, [id, notesStart, notesEnd, notesFilterMode, notesTypeFilter]);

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

    setIsSavingManual(true);
    try {
      await historicoRepository.createManual({
        userId: id,
        type: formType,
        dataHora: formatToBackendISO(formDataHora),
        deviceId: user.deviceId,
        status: formStatus
      });

      setIsModalOpen(false);
      setHistoryRevision(revision => revision + 1);
    } catch (err) {
      setFormError('Erro ao salvar batida manual.');
    } finally {
      setIsSavingManual(false);
    }
  };


  async function deletePunch(punch: Historico) {
    if (!id || punch.userId !== id || deletingPunch) return;
    if (!window.confirm(`Apagar a batida de ${getPunchTypeName(punch.type)} de ${formatDateBR(punch.dataHora)} (protocolo ${punch.protocolo})? Ela será excluída da apuração de ponto.`)) return;

    setDeletingPunch(punch.id);
    setDeleteError('');
    setDeleteNotice('');
    try {
      await historicoRepository.deletePunch(id, punch.id);
      setHistory(current => current.filter(item => item.id !== punch.id));
      setFullHistory(current => current.filter(item => item.id !== punch.id));
      setHistoryRevision(revision => revision + 1);
      setDeleteNotice('Batida apagada.');
    } catch {
      setDeleteError('Não foi possível apagar a batida. Tente novamente.');
    } finally {
      setDeletingPunch(null);
    }
  }

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setNoteFormError('');

    // Validations
    if (!noteForm.note.trim()) {
      setNoteFormError('A observação é obrigatória.');
      return;
    }
    if (new Date(noteForm.startDate) > new Date(noteForm.endDate)) {
      setNoteFormError('A data final não pode ser anterior à data inicial.');
      return;
    }

    try {
      const payload = {
        type: noteForm.type,
        startDate: formatToBackendISO(noteForm.startDate),
        endDate: formatToBackendISO(noteForm.endDate),
        note: noteForm.note
      };


      if (editingNoteId) {
        await notesService.update(id, editingNoteId, payload);
      } else {
        await notesService.create(id, payload);
      }

      setIsNoteModalOpen(false);
      setEditingNoteId(null);
      setEditingNoteId(null);
      setEditingNoteId(null);

      // Refresh list based on current mode
      if (notesFilterMode === 'PERIOD') {
        const startISO = new Date(notesStart + 'T00:00:00').toISOString();
        const endISO = new Date(notesEnd + 'T23:59:59').toISOString();
        const updated = await notesService.list(id, startISO, endISO);
        setNotes(updated);
      } else {
        const allNotes = await notesService.list(id);
        setNotes(notesTypeFilter === 'ALL' ? allNotes : allNotes.filter(n => n.type === notesTypeFilter));
      }
      setHistoryRevision(revision => revision + 1);
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Erro ao salvar observação.';
      setNoteFormError(msg);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!id || !confirm('Excluir observação?')) return;
    try {
      await notesService.delete(id, noteId);
      setNotes(n => n.filter(x => x.id !== noteId));
      setHistoryRevision(revision => revision + 1);
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Não foi possível excluir a observação.';
      alert(msg);
    }
  };

  const openNoteModal = (note?: UserNote) => {
    if (note) {
      setNoteForm({
        type: note.type,
        startDate: note.startDate.slice(0, 16),
        endDate: note.endDate.slice(0, 16),
        note: note.note
      });
      setEditingNoteId(note.id);
    } else {
      const now = new Date();
      // Ajusta para o fuso de Brasília antes de converter para string de input
      const offset = now.getTimezoneOffset() * 60000;
      const localISOTime = (new Date(now.getTime() - offset)).toISOString().slice(0, 16);

      const nowYMD = localISOTime.split('T')[0];

      setNoteForm({
        type: 'FOLGA',
        startDate: nowYMD + 'T00:00',
        endDate: nowYMD + 'T23:59',
        note: ''
      });
      setEditingNoteId(null);
    }

    setIsNoteModalOpen(true);
    setNoteFormError('');
  };

  if (!user && !loading) return <div className="p-8 text-center text-slate-500">Funcionário não encontrado.</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/users" className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        </Link>
        <div>
          <h2 className="text-2xl font-bold text-slate-800">{user?.nome}</h2>
          <p className="text-slate-500">CPF: {user ? formatCPF(user.cpf) : ''} • Device: {user?.deviceId}</p>
        </div>
      </div>

      {user && id && <UserSchedulePanel userId={id} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Calendar and Stats */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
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

          {/* Monthly Averages */}
          {averages && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <h3 className="font-bold text-slate-800 mb-4">Média Mensal (Horários)</h3>
              <div className="flex gap-2 mb-4">
                <select
                  className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50 font-bold text-slate-600 focus:outline-none"
                  value={avgMonth} onChange={(e) => setAvgMonth(Number(e.target.value))}
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(m => <option key={m} value={m}>Mês {m}</option>)}
                </select>
                <select
                  className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50 font-bold text-slate-600 focus:outline-none"
                  value={avgYear} onChange={(e) => setAvgYear(Number(e.target.value))}
                >

                  <option value={Number(actualYear) - 1}>{Number(actualYear) - 1}</option>
                  <option value={Number(actualYear)}>{Number(actualYear)}</option>
                </select>
              </div>
              <div className="space-y-3">
                {averages.averages && Object.entries(averages.averages).map(([key, val]) => (
                  <div key={key} className="flex justify-between items-center text-sm">
                    <span className="text-slate-500 font-medium text-xs uppercase tracking-wider">{getPunchTypeName(key as PunchType)}</span>
                    <span className="font-bold text-slate-800 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">{val || '—'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: History Table */}
        <div className="lg:col-span-8 space-y-6">
          {/* Notes Module */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <svg className="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                Observações (Folga / Férias / Recesso)
              </h3>
              <button onClick={() => openNoteModal()} className="text-xs bg-blue-50 text-blue-600 px-3 py-1.5 rounded-lg font-bold hover:bg-blue-100 transition-colors border border-blue-100">
                + Adicionar
              </button>
            </div>

            {/* Notes Filter Controls */}
            <div className="mb-4 bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-3">
              {/* Toggle Mode */}
              <div className="flex bg-slate-200/50 p-1 rounded-lg w-fit">
                <button
                  onClick={() => setNotesFilterMode('PERIOD')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${notesFilterMode === 'PERIOD' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Por Período
                </button>
                <button
                  onClick={() => setNotesFilterMode('TYPE')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${notesFilterMode === 'TYPE' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Todas por Tipo
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                {notesFilterMode === 'PERIOD' ? (
                  <div className="flex gap-2 items-center animate-in fade-in slide-in-from-left-2 duration-300">
                    <div className="flex flex-col">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Início</label>
                      <input
                        type="date"
                        className="bg-white border border-slate-200 text-xs font-bold text-slate-700 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-200"
                        value={notesStart}
                        onChange={e => setNotesStart(e.target.value)}
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Fim</label>
                      <input
                        type="date"
                        className="bg-white border border-slate-200 text-xs font-bold text-slate-700 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-200"
                        value={notesEnd}
                        onChange={e => setNotesEnd(e.target.value)}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col animate-in fade-in slide-in-from-left-2 duration-300">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Filtrar Tipo</label>
                    <select
                      className="bg-white border border-slate-200 text-xs font-bold text-slate-700 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-200 min-w-[150px]"
                      value={notesTypeFilter}
                      onChange={e => setNotesTypeFilter(e.target.value as any)}
                    >
                      <option value="ALL">TODOS</option>
                      <option value="FOLGA">FOLGA</option>
                      <option value="FERIAS">FERIAS</option>
                      <option value="RECESSO">RECESSO</option>
                      <option value="OUTRO">OUTRO</option>
                    </select>
                  </div>
                )}

                <div className="text-right">
                  <p className="text-[10px] text-slate-400 uppercase font-bold">Resumo do Filtro</p>
                  <p className="text-xs font-bold text-slate-600">
                    {notesFilterMode === 'PERIOD'
                      ? `De ${formatDate(notesStart + 'T00:00:00')} até ${formatDate(notesEnd + 'T00:00:00')}`
                      : `Exibindo todas (Tipo: ${notesTypeFilter === 'ALL' ? 'Todos' : notesTypeFilter})`
                    }
                  </p>

                </div>
              </div>
            </div>

            {notes.length === 0 ? (
              <div className="text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <p className="text-sm text-slate-400 italic">Nenhuma observação cadastrada para este funcionário.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {notes.map(note => (
                  <div key={note.id} className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex justify-between items-start hover:bg-white hover:shadow-sm transition-all group">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-[10px] font-bold px-2 py-1 rounded-lg bg-slate-200 text-slate-700 uppercase tracking-wider">{note.type}</span>
                        <span className="text-xs text-slate-500 font-mono flex items-center gap-1">
                          <svg className="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                          {formatDate(note.startDate)} - {formatDate(note.endDate)}
                        </span>

                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed max-w-lg">{note.note}</p>
                    </div>
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openNoteModal(note)} className="p-2 hover:bg-blue-100 rounded-lg text-slate-400 hover:text-blue-600 transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg></button>
                      <button onClick={() => handleDeleteNote(note.id)} className="p-2 hover:bg-red-100 rounded-lg text-slate-400 hover:text-red-600 transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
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
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
              Inserir Manual
            </button>
          </div>

          {deleteError && <p role="alert" className="text-sm text-rose-700">{deleteError}</p>}
          {deleteNotice && <p role="status" className="text-sm text-emerald-700">{deleteNotice}</p>}
          {historyError && (
            <div className="flex flex-wrap items-center gap-2">
              <p role="alert" className="text-sm text-rose-700">{historyError}</p>
              <button type="button" onClick={() => setHistoryRevision(revision => revision + 1)} className="text-sm font-semibold text-blue-700 hover:underline">
                Atualizar histórico
              </button>
            </div>
          )}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-[10px] uppercase text-slate-400 font-bold">
                  <tr>
                    <th className="px-6 py-4">Data/Hora</th>
                    <th className="px-6 py-4">Tipo</th>
                    <th className="px-6 py-4">Protocolo</th>
                    <th className="px-6 py-4">Status</th>
                    <th scope="col" className="px-4 py-4"><span className="sr-only">Ações</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="px-6 py-5" colSpan={5}><div className="h-4 bg-slate-50 rounded w-full"></div></td>
                      </tr>
                    ))
                  ) : history.length > 0 ? (
                    history.map((h) => (
                      <tr key={h.id} className="hover:bg-slate-50 transition-colors group">
                        <td className="px-6 py-4 font-semibold text-slate-700">{formatDateBR(h.dataHora)}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${h.type === 'ENTRY' ? 'bg-emerald-100 text-emerald-700' :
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
                        <td className="px-4 py-4 text-right">
                          <button
                            type="button"
                            title="Apagar batida"
                            aria-label={`Apagar batida ${h.protocolo}`}
                            disabled={deletingPunch !== null || Boolean(historyError)}
                            onClick={() => deletePunch(h)}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50 focus-visible:ring-2 focus-visible:ring-rose-600 disabled:opacity-50"
                          >
                            {deletingPunch === h.id
                              ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              : <Trash2 className="h-4 w-4" aria-hidden="true" />}
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-20 text-center">
                        <div className="flex flex-col items-center gap-3 text-slate-300">
                          <svg className="w-12 h-12 opacity-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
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
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Inserção Manual</h3>
                  <p className="text-xs text-slate-500">Correção administrativa</p>
                </div>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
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
                  disabled={isSavingManual}
                  className="flex-1 px-4 py-3 rounded-2xl bg-blue-600 text-white font-bold hover:bg-blue-700 shadow-xl shadow-blue-500/20 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSavingManual ? (
                    <>
                      <Loader2 className="animate-spin" size={18} />
                      Salvando...
                    </>
                  ) : (
                    'Confirmar Inserção'
                  )}
                </button>

              </div>
            </form>
          </div>
        </div>
      )}

      {/* Note Entry Modal */}
      {isNoteModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{editingNoteId ? 'Editar Observação' : 'Nova Observação'}</h3>
                  <p className="text-xs text-slate-500">Justificativas, férias ou folgas</p>
                </div>
              </div>
              <button onClick={() => setIsNoteModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleSaveNote} className="p-8 space-y-5">
              {noteFormError && (
                <div className="p-3 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-100 flex items-start gap-2">
                  <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  {noteFormError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tipo</label>
                <select
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 focus:ring-2 focus:ring-amber-100 focus:border-amber-500 focus:outline-none transition-all font-medium"
                  value={noteForm.type}
                  onChange={(e) => setNoteForm(f => ({ ...f, type: e.target.value as NoteType }))}
                >
                  <option value="FOLGA">FOLGA</option>
                  <option value="FERIAS">FÉRIAS</option>
                  <option value="RECESSO">RECESSO</option>
                  <option value="OUTRO">OUTRO</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Início</label>
                  <input
                    type="datetime-local"
                    required
                    className="w-full border border-slate-200 rounded-xl px-3 py-3 bg-slate-50 focus:ring-2 focus:ring-amber-100 focus:border-amber-500 focus:outline-none transition-all font-medium text-sm"
                    value={noteForm.startDate}
                    onChange={(e) => setNoteForm(f => ({ ...f, startDate: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Fim</label>
                  <input
                    type="datetime-local"
                    required
                    className="w-full border border-slate-200 rounded-xl px-3 py-3 bg-slate-50 focus:ring-2 focus:ring-amber-100 focus:border-amber-500 focus:outline-none transition-all font-medium text-sm"
                    value={noteForm.endDate}
                    onChange={(e) => setNoteForm(f => ({ ...f, endDate: e.target.value }))}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Observação</label>
                <textarea
                  rows={3}
                  maxLength={500}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 focus:ring-2 focus:ring-amber-100 focus:border-amber-500 focus:outline-none transition-all font-medium resize-none"
                  placeholder="Descreva o motivo..."
                  value={noteForm.note}
                  onChange={(e) => setNoteForm(f => ({ ...f, note: e.target.value }))}
                />
                <div className="text-right text-[10px] text-slate-400 font-bold">{noteForm.note.length}/500</div>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsNoteModalOpen(false)}
                  className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 rounded-2xl bg-amber-500 text-white font-bold hover:bg-amber-600 shadow-xl shadow-amber-500/20 active:scale-[0.98] transition-all"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function UserDetail() {
  const { id } = useParams<{ id: string }>();
  return <UserDetailContent key={id} id={id} />;
}
