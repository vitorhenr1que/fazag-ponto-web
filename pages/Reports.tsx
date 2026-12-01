
import { useState, useEffect, useMemo } from 'react';
import { reportsService } from '../services/api';
import { scheduleError, schedulesVisible } from '../services/schedules';
import { userRepository } from '../repositories/factory';
import { UserSummary, ReportTimeCardsResponse } from '../types';
import { formatDateBR, parseDateNoTimezone, formatDate, formatTime } from '../lib/utils';

import {
    Calendar,
    User,
    Clock,
    ArrowRight,
    FileDown,
    Search,
    AlertCircle,
    CheckCircle2,
    HelpCircle,
    ChevronRight,
    Filter,
    FileText,
    Eye
} from 'lucide-react';




type FilterMode = 'DAY' | 'WEEK' | 'MONTH' | 'CUSTOM';

// Helper local para tratar horário do relatório que vem como string UTC (ex: "13:00" para 10:00 Bahia)
const formatReportTime = (time: string | null, dateStr: string) => {
    if (!time) return '--:--';

    // Se já for ISO completo, usa o formatTime padrão
    if (time.includes('T')) return formatTime(time);

    // Se for formato HH:mm ou HH:mm:ss, assumimos que é UTC e combinamos com a data para converter
    if (time.match(/^\d{2}:\d{2}/)) {
        // Reconstrói ISO em UTC: YYYY-MM-DDTHH:mm:00Z
        const iso = `${dateStr}T${time.length === 5 ? time + ':00' : time}Z`;
        return formatTime(iso);
    }

    return time;
};

const Reports: React.FC = () => {

    const [users, setUsers] = useState<UserSummary[]>([]);
    const [selectedUserId, setSelectedUserId] = useState<string>('');
    const [filterMode, setFilterMode] = useState<FilterMode>('MONTH');
    const [customStart, setCustomStart] = useState<string>('');
    const [customEnd, setCustomEnd] = useState<string>('');
    const [result, setReportData] = useState<{ key: string; data: ReportTimeCardsResponse } | null>(null);
    const [scheduleMode, setScheduleMode] = useState(false);
    const [reportError, setReportError] = useState('');
    const [loading, setLoading] = useState(false);
    const [loadingPdf, setLoadingPdf] = useState(false);
    const [loadingUsers, setLoadingUsers] = useState(true);

    const [userSearchTerm, setUserSearchTerm] = useState('');
    const [showUserDropdown, setShowUserDropdown] = useState(false);

    // Initial fetch of users
    useEffect(() => {
        const loadUsers = async () => {
            try {
                const { users: userList } = await userRepository.list('', { page: 1, limit: 1000 });
                setUsers(userList);
                if (userList.length > 0) {
                    setSelectedUserId(userList[0].id);
                }
            } catch (error) {
                console.error("Failed to load users", error);
            } finally {
                setLoadingUsers(false);
            }
        };
        loadUsers();
    }, []);

    const filteredUsers = useMemo(() => {
        if (!userSearchTerm) return users;
        return users.filter(u =>
            u.nome.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
            u.cpf.includes(userSearchTerm)
        );
    }, [users, userSearchTerm]);

    const selectedUser = useMemo(() =>
        users.find(u => u.id === selectedUserId),
        [users, selectedUserId]);

    useEffect(() => {
        if (selectedUser && !userSearchTerm) {
            setUserSearchTerm(selectedUser.nome);
        }
    }, [selectedUser]);

    // Helper to format Date to YYYY-MM-DD without timezone shift
    const toYMD = (d: Date) => {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    // Compute range whenever filterMode or custom dates change
    const range = useMemo(() => {
        const now = new Date();
        let start = new Date();
        let end = new Date();

        if (filterMode === 'DAY') {
            start.setHours(0, 0, 0, 0);
            end.setHours(23, 59, 59, 999);
        } else if (filterMode === 'WEEK') {
            const day = now.getDay();
            const diff = now.getDate() - day;
            start = new Date(now.setDate(diff));
            start.setHours(0, 0, 0, 0);
            end = new Date(start);
            end.setDate(start.getDate() + 6);
            end.setHours(23, 59, 59, 999);
        } else if (filterMode === 'MONTH') {
            start = new Date(now.getFullYear(), now.getMonth(), 1);
            end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
            end.setHours(23, 59, 59, 999);
        } else if (filterMode === 'CUSTOM') {
            // If custom, we return the strings directly from state to avoid any Date object shift
            return {
                start: customStart,
                end: customEnd
            };
        }

        return {
            start: toYMD(start),
            end: toYMD(end)
        };
    }, [filterMode, customStart, customEnd]);


    const queryKey = JSON.stringify([selectedUserId, range.start, range.end, scheduleMode]);
    const reportData = result?.key === queryKey ? result.data : null;

    const handleGenerateReport = async () => {
        if (!selectedUserId || !range.start || !range.end || range.start > range.end) return;
        setLoading(true);
        setReportError('');
        setReportData(null);
        try {
            const data = await reportsService.getTimeCards(selectedUserId, range.start, range.end, scheduleMode);
            setReportData({ key: queryKey, data });
        } catch (error) {
            setReportError(scheduleError(error));
        } finally {
            setLoading(false);
        }
    };

    const exportReport = async (format: 'xlsx' | 'pdf', preview = false) => {
        if (!reportData) return;
        const viewer = preview ? window.open('about:blank', '_blank') : null;
        if (preview && !viewer) {
            setReportError('Permita a abertura de uma nova aba para visualizar o PDF.');
            return;
        }
        if (viewer) viewer.opener = null;
        setLoadingPdf(format === 'pdf');
        setLoading(format === 'xlsx');
        setReportError('');
        try {
            const file = await reportsService.download(format, selectedUserId, range.start, range.end, scheduleMode, preview);
            const fileUrl = URL.createObjectURL(file);
            if (viewer) {
                viewer.location.replace(fileUrl);
            } else {
                const link = document.createElement('a');
                link.href = fileUrl;
                link.download = `relatorio-ponto_${range.start}_${range.end}.${format}`;
                document.body.appendChild(link);
                link.click();
                link.remove();
            }
            window.setTimeout(() => URL.revokeObjectURL(fileUrl), 60_000);
        } catch (error) {
            viewer?.close();
            setReportError(error instanceof Error ? error.message : 'Não foi possível exportar o relatório.');
        } finally {
            setLoading(false);
            setLoadingPdf(false);
        }
    };

    const getStatusBadge = (status: string) => {

        switch (status) {
            case 'OK':
                return (
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                        <CheckCircle2 size={12} />
                        <span className="text-[10px] font-bold uppercase">OK</span>
                    </div>
                );
            case 'INCOMPLETE':
            case 'INCOMPLETO':
                return (
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100">
                        <AlertCircle size={12} />
                        <span className="text-[10px] font-bold uppercase">Pendente</span>
                    </div>
                );
            case 'JUSTIFICADO':
                return (
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                        <HelpCircle size={12} />
                        <span className="text-[10px] font-bold uppercase">Justificado</span>
                    </div>
                );
            case 'FALTA':
                return <span className="rounded-full bg-rose-100 px-2 py-1 text-xs font-semibold text-rose-800">Falta</span>;
            case 'REVISAR':
                return <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800">Revisar</span>;
            case 'PREVISTO':
            case 'EM_ANDAMENTO':
            case 'FOLGA':
                return <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                    {{ PREVISTO: 'Previsto', EM_ANDAMENTO: 'Em andamento', FOLGA: 'Folga da escala' }[status]}
                </span>;
            default:
                return (
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-50 text-slate-500 border border-slate-100">
                        <span className="text-[10px] font-bold uppercase">{status}</span>
                    </div>
                );
        }
    };

    return (
        <div className="max-w-7xl mx-auto space-y-8 pb-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <div className="flex items-center gap-2 text-blue-600 mb-2">
                        <Calendar size={20} />
                        <span className="text-sm font-bold tracking-widest uppercase">Módulo de Gestão</span>
                    </div>
                    <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight">Relatório de Ponto</h2>
                    <p className="text-slate-500 mt-2 text-lg">Visualize, analise e exporte o espelho de ponto de seus colaboradores.</p>
                </div>
            </div>

            {/* Filtros */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden">
                <div className="bg-slate-50/50 border-b border-slate-100 px-8 py-4 flex items-center gap-2">
                    <Filter size={16} className="text-slate-400" />
                    <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Parâmetros de Busca</span>
                </div>

                <div className="p-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {/* Seleção de Funcionário */}
                        <div className="space-y-3 relative">
                            <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                                <User size={16} className="text-blue-500" />
                                Colaborador
                            </label>
                            <div className="relative">
                                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                                <input
                                    type="text"
                                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-12 pr-10 py-3.5 text-slate-700 font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none"
                                    placeholder="Buscar por nome ou CPF..."
                                    value={userSearchTerm}
                                    onChange={(e) => {
                                        setUserSearchTerm(e.target.value);
                                        setShowUserDropdown(true);
                                    }}
                                    onFocus={() => setShowUserDropdown(true)}
                                    onBlur={() => setTimeout(() => setShowUserDropdown(false), 200)}
                                    disabled={loadingUsers}
                                />
                                {userSearchTerm && (
                                    <button
                                        onClick={() => {
                                            setUserSearchTerm('');
                                            setSelectedUserId('');
                                        }}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500 transition-colors"
                                    >
                                        <ArrowRight size={16} className="rotate-45" />
                                    </button>
                                )}

                                {showUserDropdown && filteredUsers.length > 0 && (
                                    <div className="absolute z-50 left-0 right-0 top-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 max-h-60 overflow-y-auto">
                                        {filteredUsers.map(u => (
                                            <button
                                                key={u.id}
                                                className={`w-full text-left px-5 py-3 hover:bg-blue-50 transition-colors flex flex-col gap-0.5 ${selectedUserId === u.id ? 'bg-blue-50/50' : ''}`}
                                                onClick={() => {
                                                    setSelectedUserId(u.id);
                                                    setUserSearchTerm(u.nome);
                                                    setShowUserDropdown(false);
                                                }}
                                            >
                                                <span className="font-bold text-slate-700 text-sm">{u.nome}</span>
                                                <span className="text-xs text-slate-400">CPF: {u.cpf}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {showUserDropdown && filteredUsers.length === 0 && userSearchTerm && (
                                    <div className="absolute z-50 left-0 right-0 top-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 text-center animate-in fade-in slide-in-from-top-2 duration-200">
                                        <p className="text-sm text-slate-500">Nenhum colaborador encontrado.</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Seleção de Período Pré-definido */}
                        <div className="space-y-3">
                            <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                                <Clock size={16} className="text-blue-500" />
                                Período
                            </label>
                            <div className="relative">
                                <select
                                    className="w-full appearance-none bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 pr-10 text-slate-700 font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none"
                                    value={filterMode}
                                    onChange={(e) => setFilterMode(e.target.value as FilterMode)}
                                >
                                    <option value="MONTH">Mês Atual</option>
                                    <option value="WEEK">Semana Atual</option>
                                    <option value="DAY">Hoje</option>
                                    <option value="CUSTOM">Personalizado</option>
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                                    <ChevronRight size={18} className="rotate-90" />
                                </div>
                            </div>
                        </div>

                        {/* Datas Customizadas */}
                        {filterMode === 'CUSTOM' && (
                            <>
                                <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                                    <label htmlFor="report-start" className="text-sm font-bold text-slate-700">Data Inicial</label>
                                    <input
                                        type="date"
                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-slate-700 font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none"
                                        id="report-start" value={customStart}
                                        onChange={(e) => setCustomStart(e.target.value)}
                                    />
                                </div>
                                <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                                    <label htmlFor="report-end" className="text-sm font-bold text-slate-700">Data Final</label>
                                    <input
                                        type="date"
                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-slate-700 font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none"
                                        id="report-end" value={customEnd}
                                        onChange={(e) => setCustomEnd(e.target.value)}
                                    />
                                </div>
                            </>
                        )}
                    </div>

                    {schedulesVisible && (
                        <div className="mt-5 space-y-3">
                            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                                <input type="checkbox" checked={scheduleMode} onChange={event => {
                                    setScheduleMode(event.target.checked);
                                    setReportError('');
                                }} />
                                Apurar pela escala
                            </label>
                        </div>
                    )}
                    {reportError && <p role="alert" className="mt-4 text-sm text-red-700">{reportError}</p>}

                    <div className="mt-8 flex flex-col sm:flex-row gap-4">
                        <button
                            onClick={handleGenerateReport}
                            disabled={loading || loadingPdf || !selectedUserId || !range.start || !range.end || range.start > range.end}
                            className="flex-1 bg-blue-600 text-white font-bold py-4 rounded-2xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/25 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                        >
                            {loading ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Gerando Relatório...
                                </>
                            ) : (
                                <>
                                    <Search size={20} />
                                    Visualizar Dados
                                </>
                            )}
                        </button>

                        {reportData && (
                            <>
                                <button
                                    onClick={() => exportReport('xlsx')}
                                    disabled={loading || loadingPdf}
                                    className="px-8 py-4 border-2 border-slate-200 text-slate-600 font-bold rounded-2xl hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                                >
                                    <FileDown size={20} className="text-emerald-600" />
                                    Exportar Excel
                                </button>

                                <button
                                    onClick={() => exportReport('pdf')}
                                    disabled={loading || loadingPdf || !selectedUserId || !range.start || !range.end}
                                    className="px-8 py-4 border-2 border-slate-200 text-slate-600 font-bold rounded-2xl hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                                >
                                    {loadingPdf ? (
                                        <div className="w-5 h-5 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
                                    ) : (
                                        <FileText size={20} className="text-rose-600" />
                                    )}
                                    {loadingPdf ? 'Baixando...' : 'Baixar PDF'}
                                </button>

                                <button
                                    onClick={() => exportReport('pdf', true)}
                                    disabled={loading || loadingPdf || !selectedUserId || !range.start || !range.end}
                                    className="px-8 py-4 border-2 border-slate-200 text-slate-600 font-bold rounded-2xl hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                                >
                                    <Eye size={20} className="text-blue-600" />
                                    Visualizar PDF
                                </button>
                            </>
                        )}


                    </div>
                </div>
            </div>

            {reportData && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700 ease-out">
                    {scheduleMode && reportData.totals.absentDays === undefined && (
                        <p role="status" className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">
                            Apuração por escala indisponível para este funcionário ou período. Exibindo o espelho padrão.
                        </p>
                    )}
                    {/* Sumário */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110 duration-500"></div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Colaborador</p>
                            <p className="text-xl font-extrabold text-slate-800 leading-tight">{reportData.user.nome}</p>
                            <p className="text-sm font-medium text-slate-500 mt-1 flex items-center gap-1">
                                <span className="bg-slate-100 px-2 py-0.5 rounded text-[10px] font-bold">CPF</span>
                                {reportData.user.cpf}
                            </p>
                        </div>

                        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110 duration-500"></div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Total Trabalhado</p>
                            <div className="flex items-baseline gap-2 mt-1">
                                <p className="text-4xl font-black text-emerald-600">{reportData.totals.workedLabel}</p>
                                <p className="text-sm font-bold text-slate-400">horas</p>
                            </div>
                            <p className="text-xs text-slate-500 mt-2 font-medium">
                                {reportData.totals.expectedLabel === undefined ? `Equivale a ${reportData.totals.workedMinutes} minutos` : `${reportData.totals.expectedLabel} h previstas`}
                            </p>
                        </div>

                        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-rose-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110 duration-500"></div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Inconsistências</p>
                            <p className={`text-4xl font-black mt-1 ${reportData.totals.incompleteDays > 0 ? 'text-rose-600' : 'text-emerald-500'}`}>
                                {reportData.totals.incompleteDays}
                            </p>
                            <p className="text-xs text-slate-500 mt-2 font-medium">Dias com marcações pendentes</p>
                            {reportData.totals.absentDays !== undefined && (
                                <p className="text-sm font-semibold text-rose-800 mt-2">
                                    {reportData.totals.absentDays} {reportData.totals.absentDays === 1 ? 'falta' : 'faltas'} · {reportData.totals.reviewDays} para revisão
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Tabela de Lançamentos */}
                    <div className="bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/40 overflow-hidden">
                        <div className="bg-slate-50/50 border-b border-slate-100 px-8 py-5">
                            <h3 className="text-lg font-bold text-slate-800">Espelho de Ponto Detalhado</h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50/50 text-[10px] uppercase text-slate-400 font-extrabold tracking-widest">
                                        <th className="px-8 py-4 border-b border-slate-100">Data e Dia</th>
                                        <th className="px-6 py-4 border-b border-slate-100">Entrada</th>
                                        <th className="px-6 py-4 border-b border-slate-100 text-center">Intervalo</th>
                                        <th className="px-6 py-4 border-b border-slate-100">Saída</th>
                                        <th className="px-6 py-4 border-b border-slate-100 text-right">Total</th>
                                        <th className="px-8 py-4 border-b border-slate-100 text-right">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {reportData.days.map((day, idx) => {
                                        const dateObj = parseDateNoTimezone(day.date);
                                        const weekDay = dateObj.toLocaleDateString('pt-BR', { weekday: 'long' });
                                        const formattedDate = formatDate(dateObj);


                                        return (
                                            <tr key={idx} className="hover:bg-blue-50/30 transition-colors group">
                                                <td className="px-8 py-5">
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-bold text-slate-700">{formattedDate}</span>
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter group-hover:text-blue-500 transition-colors">{weekDay}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5">
                                                    <span className={`text-sm font-mono px-2 py-1 rounded-lg ${day.punches.ENTRY ? 'bg-slate-100 text-slate-700' : 'text-slate-300'}`}>
                                                        {formatTime(day.punches.ENTRY) || '--:--'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-5 text-center">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <span className={`text-xs font-mono px-2 py-1 rounded-lg ${day.punches.BREAK_START ? 'bg-slate-50 text-slate-600' : 'text-slate-200'}`}>
                                                            {formatTime(day.punches.BREAK_START) || '--:--'}
                                                        </span>
                                                        <ArrowRight size={12} className="text-slate-300" />
                                                        <span className={`text-xs font-mono px-2 py-1 rounded-lg ${day.punches.BREAK_END ? 'bg-slate-50 text-slate-600' : 'text-slate-200'}`}>
                                                            {formatTime(day.punches.BREAK_END) || '--:--'}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5">
                                                    <span className={`text-sm font-mono px-2 py-1 rounded-lg ${day.punches.EXIT ? 'bg-slate-100 text-slate-700' : 'text-slate-300'}`}>
                                                        {formatTime(day.punches.EXIT) || '--:--'}
                                                    </span>
                                                </td>



                                                <td className="px-6 py-5 text-right">
                                                    <span className="text-sm font-black text-slate-800 bg-slate-100 px-3 py-1.5 rounded-xl">
                                                        {day.workedLabel}
                                                    </span>
                                                    {day.expectedLabel !== undefined && <span className="mt-1 block text-xs text-slate-600">{day.expectedLabel} previstas</span>}
                                                </td>
                                                <td className="px-8 py-5 text-right">
                                                    <div className="flex flex-col items-end gap-1.5">
                                                        {getStatusBadge(day.status)}
                                                        {day.observation && (
                                                            <div className="flex items-center gap-1 group/obs relative">
                                                                <HelpCircle size={14} className="text-slate-300 pointer-events-auto" />
                                                                <span className="text-[10px] text-slate-400 font-medium italic truncate max-w-[120px]">
                                                                    {day.observation}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>

                            {reportData.days.length === 0 && (
                                <div className="py-20 flex flex-col items-center justify-center text-slate-400">
                                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                                        <Clock size={32} className="opacity-20" />
                                    </div>
                                    <p className="font-bold">Nenhum registro encontrado</p>
                                    <p className="text-xs">Tente selecionar outro período ou colaborador.</p>
                                </div>
                            )}
                        </div>

                        {/* Footer da Tabela */}
                        <div className="bg-slate-900 px-8 py-6 flex items-center justify-between text-white">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-white/10 rounded-2xl">
                                    <Clock className="text-blue-400" size={24} />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Saldo do Período</p>
                                    <p className="text-2xl font-black text-white">{reportData.totals.workedLabel} <span className="text-sm font-bold text-slate-400">trabalhadas</span></p>
                                </div>
                            </div>
                            <div className="text-right hidden sm:block">
                                <p className="text-xs text-slate-400 mb-1">Total de dias processados</p>
                                <p className="text-xl font-bold">{reportData.days.length}</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {!reportData && !loading && (
                <div className="py-24 flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-[40px] bg-slate-50/50">
                    <div className="w-20 h-20 bg-white rounded-3xl shadow-xl shadow-slate-200/50 flex items-center justify-center mb-6 text-blue-500">
                        <Search size={32} />
                    </div>
                    <h3 className="text-xl font-extrabold text-slate-800">Aguardando Parâmetros</h3>
                    <p className="text-slate-500 mt-2 max-w-xs text-center">Selecione o funcionário e o período desejado para gerar o espelho de ponto.</p>
                </div>
            )}
        </div>
    );
};

export default Reports;
