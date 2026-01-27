
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { userRepository } from '../repositories/factory';
import { User, UserSummary } from '../types';
import { formatCPF, formatDateBR, formatDate, formatTime } from '../lib/utils';


const Users: React.FC = () => {
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  // Estado do Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    nome: '',
    cpf: '',
    deviceId: '',
    funcao: '',
    departamento: '',
    admissao: '',
    pisPasep: ''
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const result = await userRepository.list(search, { page, limit });
      setUsers(result.users);
      setTotal(result.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [page, search]);

  const handleOpenModal = (user: User | null = null) => {
    setError('');
    if (user) {
      setEditingUser(user);
      setFormData({
        nome: user.nome,
        cpf: user.cpf,
        deviceId: user.deviceId,
        funcao: user.funcao || '',
        departamento: user.departamento || '',
        admissao: user.admissao ? user.admissao.split('T')[0] : '', // Formata para input type date
        pisPasep: user.pisPasep || ''
      });
    } else {
      setEditingUser(null);
      setFormData({
        nome: '',
        cpf: '',
        deviceId: '',
        funcao: '',
        departamento: '',
        admissao: '',
        pisPasep: ''
      });
    }

    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    // Limpeza básica de CPF para enviar apenas números
    const cleanCPF = formData.cpf.replace(/\D/g, '');
    if (cleanCPF.length !== 11) {
      setError('O CPF deve ter 11 dígitos.');
      setSaving(false);
      return;
    }

    // Montagem do payload seguindo o contrato da API
    const payload = {
      nome: formData.nome,
      cpf: cleanCPF,
      deviceId: formData.deviceId,
      funcao: formData.funcao.trim() || null,
      departamento: formData.departamento.trim() || null,
      admissao: formData.admissao || null, // Já vem como YYYY-MM-DD do input date
      pisPasep: formData.pisPasep.trim() || null
    };

    try {
      if (editingUser) {
        await userRepository.update(editingUser.id, payload);
      } else {
        await userRepository.create(payload);
      }
      setIsModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Erro ao processar solicitação. Verifique os dados.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Funcionários</h2>
          <p className="text-slate-500 mt-1 font-medium">Gestão de pessoal e cadastro no sistema.</p>
        </div>

        <div className="flex gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <input
              type="text"
              placeholder="Buscar por nome ou CPF..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all shadow-sm"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <svg className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="bg-blue-600 text-white px-6 py-2.5 rounded-2xl text-sm font-bold flex items-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 active:scale-[0.98]"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
            Novo Cadastro
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[10px] uppercase text-slate-400 font-bold">
              <tr>
                <th className="px-8 py-5">Nome</th>
                <th className="px-8 py-5">CPF</th>
                <th className="px-8 py-5">Device ID</th>
                <th className="px-8 py-5">Batidas</th>
                <th className="px-8 py-5">Último Ponto</th>
                <th className="px-8 py-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-8 py-5"><div className="h-4 w-32 bg-slate-100 rounded"></div></td>
                    <td className="px-8 py-5"><div className="h-4 w-24 bg-slate-100 rounded"></div></td>
                    <td className="px-8 py-5"><div className="h-4 w-24 bg-slate-100 rounded"></div></td>
                    <td className="px-8 py-5"><div className="h-4 w-8 bg-slate-100 rounded"></div></td>
                    <td className="px-8 py-5"><div className="h-4 w-32 bg-slate-100 rounded"></div></td>
                    <td className="px-8 py-5 text-right"><div className="h-8 w-24 bg-slate-100 rounded ml-auto"></div></td>
                  </tr>
                ))
              ) : users.length > 0 ? (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-8 py-5">
                      <Link to={`/users/${u.id}`}>
                        <p className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{u.nome}</p>
                      </Link>

                      <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wider">Funcionário</p>
                    </td>
                    <td className="px-8 py-5 text-slate-600 font-medium">{formatCPF(u.cpf)}</td>
                    <td className="px-8 py-5">
                      <span className="font-mono text-[11px] px-2 py-1 bg-slate-100 text-slate-500 rounded-lg">{u.deviceId}</span>
                    </td>
                    <td className="px-8 py-5 font-bold text-slate-900">{u.totalBatidas}</td>
                    <td className="px-8 py-5 text-slate-500 font-medium">
                      {u.ultimaBatida ? formatDateBR(u.ultimaBatida) : <span className="text-slate-300 italic">Nunca</span>}
                    </td>
                    <td className="px-8 py-5 text-right">
                      <div className="flex justify-end gap-3">
                        <button
                          onClick={() => handleOpenModal(u)}
                          className="p-2.5 text-slate-400 hover:text-amber-500 hover:bg-amber-50 rounded-xl transition-all"
                          title="Editar Dados"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        </button>
                        <Link to={`/users/${u.id}`} className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all" title="Ver Histórico">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-8 py-24 text-center">
                    <div className="flex flex-col items-center gap-4 text-slate-300">
                      <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center">
                        <svg className="w-10 h-10 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                      </div>
                      <p className="font-semibold text-slate-400">Nenhum funcionário cadastrado.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-between items-center px-6">
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Página {page} de {Math.ceil(total / limit) || 1}</p>
        <div className="flex gap-2">
          <button
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}
            className="px-6 py-2.5 border border-slate-200 rounded-2xl text-xs font-bold disabled:opacity-30 hover:bg-slate-100 transition-all"
          >
            Anterior
          </button>
          <button
            disabled={page * limit >= total}
            onClick={() => setPage(p => p + 1)}
            className="px-6 py-2.5 border border-slate-200 rounded-2xl text-xs font-bold disabled:opacity-30 hover:bg-slate-100 transition-all"
          >
            Próximo
          </button>
        </div>
      </div>

      {/* MODAL DE CADASTRO / EDIÇÃO */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-200">
            <div className="px-8 py-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${editingUser ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'}`}>
                  {editingUser ? (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  ) : (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">{editingUser ? 'Editar Registro' : 'Novo Funcionário'}</h3>
                  <p className="text-xs text-slate-500 font-medium">Preencha os dados do colaborador.</p>
                </div>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-5">
              {error && <div className="p-4 bg-red-50 text-red-600 text-xs font-bold rounded-2xl border border-red-100 shadow-sm">{error}</div>}

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Nome Completo</label>
                <input
                  required
                  type="text"
                  placeholder="Nome do colaborador"
                  className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 bg-slate-50 focus:ring-4 focus:ring-blue-100 focus:border-blue-500 focus:outline-none transition-all font-medium"
                  value={formData.nome}
                  onChange={(e) => setFormData(f => ({ ...f, nome: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">CPF (somente números)</label>
                <input
                  required
                  type="text"
                  maxLength={11}
                  placeholder="00000000000"
                  className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 bg-slate-50 focus:ring-4 focus:ring-blue-100 focus:border-blue-500 focus:outline-none transition-all font-medium"
                  value={formData.cpf}
                  onChange={(e) => setFormData(f => ({ ...f, cpf: e.target.value.replace(/\D/g, '') }))}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">ID do Dispositivo</label>
                <input
                  required
                  type="text"
                  placeholder="ID exclusivo do dispositivo"
                  className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 bg-slate-50 focus:ring-4 focus:ring-blue-100 focus:border-blue-500 focus:outline-none transition-all font-mono text-sm"
                  value={formData.deviceId}
                  onChange={(e) => setFormData(f => ({ ...f, deviceId: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Função</label>
                  <input
                    type="text"
                    placeholder="Ex: Atendimento"
                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 bg-slate-50 focus:ring-4 focus:ring-blue-100 focus:border-blue-500 focus:outline-none transition-all font-medium"
                    value={formData.funcao}
                    onChange={(e) => setFormData(f => ({ ...f, funcao: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Departamento</label>
                  <input
                    type="text"
                    placeholder="Ex: Financeiro"
                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 bg-slate-50 focus:ring-4 focus:ring-blue-100 focus:border-blue-500 focus:outline-none transition-all font-medium"
                    value={formData.departamento}
                    onChange={(e) => setFormData(f => ({ ...f, departamento: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Data de Admissão</label>
                  <input
                    type="date"
                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 bg-slate-50 focus:ring-4 focus:ring-blue-100 focus:border-blue-500 focus:outline-none transition-all font-medium"
                    value={formData.admissao}
                    onChange={(e) => setFormData(f => ({ ...f, admissao: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">PIS / PASEP</label>
                  <input
                    type="text"
                    placeholder="000.00000.00.0"
                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 bg-slate-50 focus:ring-4 focus:ring-blue-100 focus:border-blue-500 focus:outline-none transition-all font-medium"
                    value={formData.pisPasep}
                    onChange={(e) => setFormData(f => ({ ...f, pisPasep: e.target.value }))}
                  />
                </div>
              </div>


              <div className="pt-6 flex gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-4 rounded-2xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-all text-sm"
                >
                  Descartar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={`flex-1 px-4 py-4 rounded-2xl text-white font-bold shadow-xl active:scale-[0.98] transition-all text-sm flex items-center justify-center gap-2 ${editingUser ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/20'
                    }`}
                >
                  {saving ? (
                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  ) : (
                    editingUser ? 'Salvar Alterações' : 'Concluir Cadastro'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
