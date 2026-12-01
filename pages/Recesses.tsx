import { useEffect, useState, type FormEvent } from 'react';
import { CalendarOff } from 'lucide-react';
import { recessService, type Recess, type RecessPeriod } from '../services/recesses';
import { scheduleError } from '../services/schedules';

const blankPeriod: RecessPeriod = { startDate: '', endDate: '', reason: '' };
const fieldClass = 'mt-1 block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800';
const dateLabel = (date: string) => date.split('-').reverse().join('/');

export default function Recesses() {
  const [recesses, setRecesses] = useState<Recess[]>([]);
  const [period, setPeriod] = useState(blankPeriod);
  const [editingId, setEditingId] = useState<string>();
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const request = new AbortController();
    setLoading(true);
    setLoadError('');
    recessService.list(request.signal)
      .then(data => { if (!request.signal.aborted) setRecesses(data); })
      .catch(error => { if (!request.signal.aborted) setLoadError(scheduleError(error)); })
      .finally(() => { if (!request.signal.aborted) setLoading(false); });
    return () => request.abort();
  }, [loadAttempt]);

  function edit(recess?: Recess) {
    setEditingId(recess?.id);
    setPeriod(recess ? {
      startDate: recess.startDate,
      endDate: recess.startDate === recess.endDate ? '' : recess.endDate,
      reason: recess.reason,
    } : blankPeriod);
    setError('');
    setNotice('');
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const saved = await recessService.save({ ...period, endDate: period.endDate || period.startDate }, editingId);
      setRecesses(current => [...current.filter(recess => recess.id !== saved.id), saved].sort((a, b) =>
        b.startDate.localeCompare(a.startDate) || a.endDate.localeCompare(b.endDate)));
      edit();
      setNotice(editingId ? 'Recesso atualizado.' : 'Recesso declarado para toda a equipe.');
    } catch (error) {
      setError(scheduleError(error));
    } finally {
      setSaving(false);
    }
  }

  async function remove(recess: Recess) {
    const dates = recess.startDate === recess.endDate ? dateLabel(recess.startDate)
      : `${dateLabel(recess.startDate)} a ${dateLabel(recess.endDate)}`;
    if (!window.confirm(`Remover o recesso de ${dates}? A apuração de ponto voltará a seguir as escalas neste período.`)) return;

    setError('');
    setNotice('');
    setSaving(true);
    try {
      await recessService.remove(recess.id);
      setRecesses(current => current.filter(item => item.id !== recess.id));
      if (editingId === recess.id) edit();
      setNotice('Recesso removido.');
    } catch (error) {
      setError(scheduleError(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-5">
      <header className="flex items-center gap-3">
        <CalendarOff aria-hidden className="shrink-0 text-blue-700" />
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Recessos</h1>
          <p className="text-sm text-slate-600">Nos dias de recesso, a ausência de batidas é justificada para toda a equipe.</p>
        </div>
      </header>

      <form onSubmit={save} aria-labelledby="recess-form-title" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 id="recess-form-title" className="text-lg font-bold text-slate-800">{editingId ? 'Editar recesso' : 'Declarar recesso'}</h2>
        <fieldset disabled={saving || loading || Boolean(loadError)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_2fr]">
            <label className="min-w-0 text-sm font-semibold text-slate-700">
              Data inicial
              <input type="date" required min="1000-01-01" max="9999-12-31" className={fieldClass}
                value={period.startDate} onChange={event => setPeriod({ ...period, startDate: event.target.value })} />
            </label>
            <label className="min-w-0 text-sm font-semibold text-slate-700">
              Data final (opcional)
              <input type="date" min={period.startDate || '1000-01-01'} max="9999-12-31" className={fieldClass}
                value={period.endDate} onChange={event => setPeriod({ ...period, endDate: event.target.value })} />
            </label>
            <label className="min-w-0 text-sm font-semibold text-slate-700">
              Motivo (opcional)
              <input maxLength={100} className={fieldClass} value={period.reason}
                onChange={event => setPeriod({ ...period, reason: event.target.value })} />
            </label>
          </div>
          <p className="text-sm text-slate-600">Para declarar um único dia, preencha apenas a data inicial.</p>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={saving} className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60">
              {editingId ? 'Salvar alterações' : 'Declarar recesso'}
            </button>
            {editingId && <button type="button" onClick={() => edit()} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Cancelar edição
            </button>}
          </div>
        </fieldset>
      </form>

      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      {notice && <p role="status" className="text-sm font-semibold text-emerald-700">{notice}</p>}

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-lg font-bold text-slate-800">Recessos declarados</h2>
        {loading && <p role="status" className="text-sm text-slate-600">Carregando recessos…</p>}
        {loadError && (
          <div className="space-y-2">
            <p role="alert" className="text-sm text-red-700">{loadError}</p>
            <button type="button" onClick={() => setLoadAttempt(attempt => attempt + 1)} className="text-sm font-semibold text-blue-700 hover:underline">
              Tentar novamente
            </button>
          </div>
        )}
        {!loading && !loadError && recesses.length === 0 && <p className="text-sm text-slate-600">Nenhum recesso declarado.</p>}
        <ul className="divide-y divide-slate-100">
          {recesses.map(recess => (
            <li key={recess.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800">
                  <time dateTime={recess.startDate}>{dateLabel(recess.startDate)}</time>
                  {recess.startDate !== recess.endDate && <> a <time dateTime={recess.endDate}>{dateLabel(recess.endDate)}</time></>}
                </p>
                {recess.reason && <p className="break-words text-sm text-slate-600">{recess.reason}</p>}
              </div>
              <div className="flex gap-3 text-sm font-semibold">
                <button type="button" disabled={saving} onClick={() => edit(recess)} className="text-blue-700 hover:underline disabled:opacity-60">Editar</button>
                <button type="button" disabled={saving} onClick={() => remove(recess)} className="text-rose-700 hover:underline disabled:opacity-60">Remover</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
