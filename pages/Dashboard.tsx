
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { historicoRepository } from '../repositories/factory';
import { DashboardStats, Historico } from '../types';
import { formatDateBR, getPunchTypeName } from '../lib/utils';

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recent, setRecent] = useState<Historico[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const [s, r] = await Promise.all([
        historicoRepository.getDashboardStats(),
        historicoRepository.listRecent(10)
      ]);
      setStats(s);
      setRecent(r);
      setLoading(false);
    };
    fetchData();
  }, []);

  if (loading) return <div className="animate-pulse space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="h-32 bg-slate-200 rounded-2xl"></div>
      <div className="h-32 bg-slate-200 rounded-2xl"></div>
      <div className="h-32 bg-slate-200 rounded-2xl"></div>
    </div>
    <div className="h-96 bg-slate-200 rounded-2xl"></div>
  </div>;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <div>
        <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Monitoramento</h2>
        <p className="text-slate-500 mt-1 font-medium">Relatório operacional em tempo real.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Batidas Hoje</p>
              <p className="text-3xl font-bold text-slate-900 mt-0.5">{stats?.totalHoje}</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Aguardando Revisão</p>
              <p className="text-3xl font-bold text-amber-600 mt-0.5">{stats?.pendentes}</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Quadro de Pessoal</p>
              <p className="text-3xl font-bold text-slate-900 mt-0.5">{stats?.funcionariosAtivos}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-8 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <h3 className="font-bold text-slate-900">Histórico Recente</h3>
          <Link to="/pending" className="text-sm font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1.5 transition-colors group">
            Ver logs completos
            <svg className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3"/></svg>
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[10px] uppercase text-slate-400 font-bold">
              <tr>
                <th className="px-8 py-4">Funcionário</th>
                <th className="px-8 py-4">Tipo</th>
                <th className="px-8 py-4">Data/Hora</th>
                <th className="px-8 py-4">Status</th>
                <th className="px-8 py-4 text-right">Ficha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              
              {recent.map((h) => (
                
                <tr key={h.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-8 py-4">
                    <p className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{h.user?.nome}</p>
                    <p className="text-[10px] font-mono text-slate-400 mt-0.5">{h.user?.cpf}</p>
                  </td>
                  <td className="px-8 py-4">
                    <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${
                      h.type === 'ENTRY' ? 'bg-emerald-100 text-emerald-700' :
                      h.type === 'EXIT' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {getPunchTypeName(h.type)}
                    </span>
                  </td>
                  <td className="px-8 py-4 text-slate-600 font-medium">
                    {formatDateBR(h.dataHora)}
                  </td>
                  <td className="px-8 py-4">
                    {h.status ? (
                      <span className="flex items-center gap-2 text-emerald-600 font-bold text-xs">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                        Validada
                      </span>
                    ) : (
                      <span className="flex items-center gap-2 text-slate-400 font-bold text-xs">
                        <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>
                        Logado
                      </span>
                    )}
                  </td>
                  <td className="px-8 py-4 text-right">
                    <Link to={`/users/${h.userId}`} className="inline-flex p-2 bg-slate-100 text-slate-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
