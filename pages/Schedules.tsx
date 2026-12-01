import { useEffect, useState, type FormEvent } from 'react';
import { CalendarRange, Clock3 } from 'lucide-react';
import { type CycleDay, type ScheduleVersion, type Shift, scheduleError, scheduleService } from '../services/schedules';

const weekdays = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const dayShift: Shift = { start: '08:00', end: '17:00', breakStart: '12:00', breakEnd: '13:00' };

function preset(size: number): CycleDay[] {
  if (size === 2) return [{ start: '07:00', end: '19:00', breakStart: null, breakEnd: null }, null];
  return Array.from({ length: size }, (_, day) => day < 7
    ? day === 4 || day === 6 ? null : { ...dayShift }
    : day <= 11 ? { ...dayShift } : null);
}

function paidMinutes(day: CycleDay) {
  if (!day) return 0;
  const minute = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };
  const start = minute(day.start);
  const afterStart = (time: string) => (minute(time) - start + 1440) % 1440;
  const interval = day.breakStart && day.breakEnd ? afterStart(day.breakEnd) - afterStart(day.breakStart) : 0;
  return Math.max(0, afterStart(day.end) - Math.max(0, interval));
}

function duration(minutes: number) {
  return `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`;
}

const inputClass = 'w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm text-slate-800';

function ScheduleEditor() {
  const [schedules, setSchedules] = useState<ScheduleVersion[]>([]);
  const [source, setSource] = useState<ScheduleVersion | null>(null);
  const [name, setName] = useState('');
  const [days, setDays] = useState(() => preset(7));
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    setLoading(true);
    setLoadError('');
    scheduleService.list(request.signal)
      .then(data => { if (!request.signal.aborted) setSchedules(data); })
      .catch(error => { if (!request.signal.aborted) setLoadError(scheduleError(error)); })
      .finally(() => { if (!request.signal.aborted) setLoading(false); });
    return () => request.abort();
  }, [loadAttempt]);

  function load(schedule: ScheduleVersion | null) {
    setSource(schedule);
    setName(schedule?.name ?? '');
    setDays(schedule?.days ?? preset(7));
    setNotice('');
    setError('');
  }

  function updateDay(index: number, shift: CycleDay) {
    setDays(current => current.map((day, position) => position === index ? shift : day));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const published = await scheduleService.save({ name, days, scheduleId: source?.scheduleId });
      const exists = schedules.some(schedule => schedule.scheduleId === published.scheduleId);
      setSchedules(current => exists
        ? current.map(schedule => schedule.scheduleId === published.scheduleId ? published : schedule)
        : [published, ...current]);
      setSource(published);
      setName(published.name);
      setDays(published.days);
      setNotice(`Versão ${published.version} publicada. Para aplicá-la, faça o vínculo no cadastro do funcionário.`);
    } catch (error) {
      setError(scheduleError(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(13rem,1fr)_minmax(0,3fr)]">
      <aside className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-slate-800">Escalas cadastradas</h2>
          <button type="button" disabled={saving} onClick={() => load(null)} className="text-sm font-bold text-blue-700">Nova escala</button>
        </div>
        {loadError && (
          <div className="mb-3 space-y-2">
            <p role="alert" className="text-sm text-red-700">{loadError}</p>
            <button type="button" onClick={() => setLoadAttempt(attempt => attempt + 1)}
              className="text-sm font-semibold text-blue-700 hover:underline">Tentar novamente</button>
          </div>
        )}
        {loading && <p className="text-sm text-slate-600">Carregando escalas…</p>}
        {!schedules.length && !loading && !loadError && <p className="text-sm text-slate-600">Nenhuma escala cadastrada.</p>}
        <ul className="space-y-2">
          {schedules.map(schedule => (
            <li key={schedule.scheduleId}>
              <button type="button" disabled={saving} aria-pressed={source?.scheduleId === schedule.scheduleId}
                onClick={() => load(schedule)} className={`w-full rounded-xl border px-3 py-2 text-left ${source?.scheduleId === schedule.scheduleId ? 'border-blue-200 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                <span className="block break-words text-sm font-semibold text-slate-800">{schedule.name}</span>
                <span className="text-xs text-slate-600">{schedule.days.length} dias · versão {schedule.version}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold text-slate-800">{source ? 'Editar escala' : 'Nova escala'}</h2>
        <fieldset disabled={saving || loading || Boolean(loadError)} className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="space-y-1 text-sm font-semibold text-slate-700">Nome da escala
              <input required maxLength={100} className={inputClass} value={name} onChange={event => setName(event.target.value)} />
            </label>
            <div className="space-y-1 text-sm font-semibold text-slate-700"><label htmlFor="schedule-cycle">Ciclo</label>
              <select id="schedule-cycle" className={inputClass} value={days.length} onChange={event => setDays(preset(Number(event.target.value)))}>
                <option value={7}>Semanal · 7 dias</option>
                <option value={14}>Revezamento · 14 dias</option>
                <option value={2}>Plantão alternado · 2 dias</option>
              </select>
            </div>
          </div>

          <p className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-800">
            <Clock3 size={16} aria-hidden />
            <span><strong>{duration(days.reduce((sum, day) => sum + paidMinutes(day), 0))}</strong> previstas por ciclo</span>
            {days.length === 14 && <span className="ml-auto text-xs">
              Semana A {duration(days.slice(0, 7).reduce((sum, day) => sum + paidMinutes(day), 0))} · Semana B {duration(days.slice(7).reduce((sum, day) => sum + paidMinutes(day), 0))}
            </span>}
          </p>
          <p className="text-sm text-slate-600">Um horário de saída anterior ao de entrada encerra o turno no dia seguinte.</p>
          <div className="divide-y divide-slate-200">
            {days.map((day, index) => {
              const label = days.length === 2 ? `Dia ${index + 1}` : weekdays[index % 7];
              return (
                <div key={index} className="grid gap-2 py-3 lg:grid-cols-[9rem_minmax(0,1fr)]">
                  <div>
                    {days.length === 14 && (index === 0 || index === 7) && <p className="mb-2 text-xs font-bold uppercase tracking-wide text-blue-700">Semana {index === 0 ? 'A' : 'B'}</p>}
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                      <input type="checkbox" checked={Boolean(day)} onChange={event => updateDay(index, event.target.checked ? { ...dayShift } : null)} />
                      {label}
                    </label>
                    {!day && <span className="ml-5 text-xs text-slate-600">Folga</span>}
                  </div>
                  {day && <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {([
                      ['start', 'Entrada'], ['breakStart', 'Início do intervalo'], ['breakEnd', 'Fim do intervalo'], ['end', 'Saída'],
                    ] as const).map(([field, fieldLabel]) => (
                      <label key={field} className="space-y-1 text-xs text-slate-600">
                        {fieldLabel}
                        <input type="time" className={inputClass} aria-label={`${label} ${index + 1}, ${fieldLabel}`}
                          required={field === 'start' || field === 'end'} value={day[field] ?? ''}
                          onChange={event => updateDay(index, { ...day, [field]: event.target.value || null })} />
                      </label>
                    ))}
                  </div>}
                </div>
              );
            })}
          </div>
          {source && <p className="text-sm text-slate-600">Os vínculos existentes continuam usando a versão aplicada a cada funcionário.</p>}
          <button className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60">
            {saving ? 'Salvando…' : source ? 'Publicar nova versão' : 'Salvar escala'}
          </button>
        </fieldset>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}
      </form>
    </div>
  );
}

export default function Schedules() {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <CalendarRange aria-hidden className="text-blue-700" />
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Escalas</h1>
          <p className="text-sm text-slate-600">Cadastre os ciclos de trabalho e folga da equipe.</p>
        </div>
      </div>
      <ScheduleEditor />
    </section>
  );
}
