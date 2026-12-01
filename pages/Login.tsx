import { useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { ArrowRight, Clock3, Eye, EyeOff } from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login, isAuthenticated, loading } = useAuth();
  const location = useLocation();
  const from = location.state?.from;
  const destination = from && typeof from.pathname === 'string' && /^\/(?!\/)/.test(from.pathname) && from.pathname !== '/login'
    ? { pathname: from.pathname, search: from.search }
    : '/';

  if (isAuthenticated) return <Navigate to={destination} replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || loading) return;
    setSubmitting(true);
    setError('');
    try {
      await login(username, password);
    } catch (error) {
      if (isAxiosError(error) && error.config?.url === '/rh/auth/session' && error.response?.status === 401) {
        setError('O navegador não conseguiu manter a sessão com a API.');
      } else if (isAxiosError(error) && typeof error.response?.data?.error === 'string') {
        setError(error.response.data.error);
      } else {
        setError('Não foi possível conectar à API. Tente novamente.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const input = 'w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20';

  return (
    <main className="grid min-h-screen bg-slate-50 text-slate-900 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="relative isolate overflow-hidden bg-slate-950 px-7 py-7 text-white sm:px-12 lg:flex lg:flex-col lg:justify-between lg:px-16 lg:py-16">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-60"
          style={{ background: 'radial-gradient(ellipse at 15% 100%, #1e40af 0%, transparent 56%), repeating-linear-gradient(120deg, transparent 0 79px, #ffffff0d 80px 81px)' }} />
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl border border-blue-400/50 bg-blue-600 text-white">
            <Clock3 size={22} aria-hidden />
          </span>
          <span className="text-lg font-bold tracking-tight">Ponto UNIFAZAG</span>
        </div>
        <div className="hidden lg:block">
          <p className="max-w-sm text-5xl font-bold leading-tight tracking-tight">Gestão de ponto e escalas</p>
        </div>
        <p className="hidden text-sm text-slate-300 lg:block">Centro Universitário Zacarias de Góes</p>
      </div>

      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Entrar no painel do RH</h1>
          <form onSubmit={submit} className="mt-8 space-y-5">
            <label className="block space-y-2 text-sm font-semibold">
              Usuário
              <input className={input} name="username" autoComplete="username" autoCapitalize="none" required maxLength={128}
                value={username} onChange={event => { setUsername(event.target.value); setError(''); }} />
            </label>
            <div className="space-y-2">
              <label htmlFor="rh-password" className="block text-sm font-semibold">Senha</label>
              <div className="relative">
                <input id="rh-password" name="password" className={`${input} pr-14`} type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password" required maxLength={256} value={password}
                  onChange={event => { setPassword(event.target.value); setError(''); }} />
                <button type="button" className="absolute inset-y-0 right-1 flex items-center rounded-lg px-3 text-slate-600 hover:text-slate-900 focus-visible:outline-blue-700"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setShowPassword(value => !value)}>
                  {showPassword ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
                </button>
              </div>
            </div>
            {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
            <button disabled={submitting || loading}
              className="flex w-full items-center justify-between rounded-xl bg-blue-700 px-4 py-3 font-bold text-white hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60">
              {submitting ? 'Entrando…' : 'Entrar'} <ArrowRight size={18} aria-hidden />
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
