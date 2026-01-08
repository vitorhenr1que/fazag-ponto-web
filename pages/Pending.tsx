
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { historicoRepository } from '../repositories/factory';
import { Historico } from '../types';
import { formatDateBR, getPunchTypeName } from '../lib/utils';

const Pending: React.FC = () => {
  const [history, setHistory] = useState<Historico[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 10;

  const fetchPending = async () => {
    setLoading(true);
    // Fetch records with status=false (unvalidated/manual entries)
    const result = await historicoRepository.listPending({ page, limit });
    setHistory(result.history);
    setTotal(result.total);
    setLoading(false);
  };

  useEffect(() => {
    fetchPending();
  }, [page]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Logs Administrativos</h2>
        <p className="text-slate-500 mt-1 font-medium">Registros manuais ou aguardando verificação sistêmica.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[10px] uppercase text-slate-400 font-bold">
              <tr>
                <th className="px-8 py-4">Funcionário</th>
                <th className="px-8 py-4">Tipo</th>
                <th className="px-8 py-4">Data/Hora</th>
                <th className="px-8 py-4">Protocolo</th>
                <th className="px-8 py-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-8 py-5" colSpan={5}><div className="h-4 bg-slate-50 rounded"></div></td>
                  </tr>
                ))
              ) : history.length > 0 ? (
                history.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-8 py-4">
                      <p className="font-bold text-slate-900">{h.user?.nome}</p>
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
                    <td className="px-8 py-4 font-mono text-[10px] text-slate-400 group-hover:text-slate-600 transition-colors">
                      {h.protocolo}
                    </td>
                    <td className="px-8 py-4 text-right">
                      <Link to={`/users/${h.userId}`} className="inline-flex items-center gap-2 bg-slate-100 text-slate-600 px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-600 hover:text-white transition-all">
                        Ver Ficha
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-3 text-slate-300">
                      <svg className="w-16 h-16 opacity-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                      <p className="font-semibold">Nenhum registro pendente de revisão.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-between items-center px-4">
        <p className="text-xs font-bold text-slate-400 uppercase tracking-tight">Página {page} • {total} registros encontrados</p>
        <div className="flex gap-2">
          <button 
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}
            className="px-5 py-2.5 border border-slate-200 rounded-xl text-xs font-bold disabled:opacity-30 hover:bg-slate-50 transition-all active:scale-[0.98]"
          >
            Anterior
          </button>
          <button 
            disabled={page * limit >= total}
            onClick={() => setPage(p => p + 1)}
            className="px-5 py-2.5 border border-slate-200 rounded-xl text-xs font-bold disabled:opacity-30 hover:bg-slate-50 transition-all active:scale-[0.98]"
          >
            Próximo
          </button>
        </div>
      </div>
    </div>
  );
};

export default Pending;
