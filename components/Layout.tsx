

import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { CalendarOff, CalendarRange } from 'lucide-react';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { username, logout } = useAuth();
  const [logoutError, setLogoutError] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    setLogoutError('');
    try {
      await logout();
    } catch {
      setLogoutError('Não foi possível encerrar a sessão. Tente novamente.');
    } finally {
      setSigningOut(false);
    }
  }

  const navItems = [
    {
      label: 'Dashboard', path: '/', icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
      )
    },
    {
      label: 'Funcionários', path: '/users', icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
      )
    },
    { label: 'Escalas', path: '/schedules', icon: <CalendarRange className="h-5 w-5" aria-hidden /> },
    { label: 'Recessos', path: '/recesses', icon: <CalendarOff className="h-5 w-5" aria-hidden /> },
    {
      label: 'Registros', path: '/pending', icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
      )
    },
    {
      label: 'Relatórios', path: '/reports', icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
      )
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 md:flex-row">
      {/* Sidebar */}
      <aside className="z-20 flex w-full flex-col bg-slate-900 text-slate-300 md:fixed md:inset-y-0 md:w-64 md:shadow-2xl">
        <div className="p-6">
          <h1 className="text-xl font-bold text-white flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-sm shadow-lg shadow-blue-500/30">RH</div>
            <span>Ponto UNIFAZAG</span>
          </h1>
        </div>

        <nav className="grid flex-1 grid-cols-2 gap-1 px-4 py-3 sm:grid-cols-3 md:block md:space-y-1 md:py-4">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2 rounded-xl px-2 py-2 text-sm md:gap-3 md:px-4 md:py-3 md:text-base transition-all ${isActive ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'hover:bg-slate-800'
                  }`}
              >
                {item.icon}
                <span className="font-semibold">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center justify-between gap-3 px-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold border border-slate-600">
                ADM
              </div>
              <div className="text-sm">
                <p className="font-semibold text-white">{username ?? 'Gestor'}</p>
                <p className="text-xs text-slate-500">Administrador</p>
              </div>
            </div>
            <button
              onClick={signOut}
              disabled={signingOut}
              className="p-2 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-red-400 transition-colors"
              title="Sair do sistema"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
          </div>
          {logoutError && <p role="alert" className="mt-2 text-xs text-rose-200">{logoutError}</p>}
        </div>
      </aside>

      {/* Content Area */}
      <main className="min-h-screen min-w-0 flex-1 p-4 md:ml-64 md:p-8">
        {children}
      </main>
    </div>
  );
};

export default Layout;
