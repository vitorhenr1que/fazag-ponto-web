import { useEffect, useState, type FormEvent } from 'react';
import { CalendarRange } from 'lucide-react';
import { Link } from 'react-router-dom';
import { type SchedulePreview, type ScheduleVersion, scheduleError, scheduleService } from '../services/schedules';

const bahiaDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Bahia', year: 'numeric', month: '2-digit', day: '2-digit',
});
const labelDate = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });
const dateLabel = (date: string) => date.slice(0, 10).split('-').reverse().join('/');
const excuseLabel = { FOLGA: 'Folga avulsa', FERIAS: 'Férias', RECESSO: 'Recesso' };
const field = 'w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';

function ScheduleAssignment({ userId }: { userId: string }) {
  const parts = bahiaDate.formatToParts(new Date());
  const value = (type: string) => parts.find(part => part.type === type)?.value;
  const today = `${value('year')}-${value('month')}-${value('day')}`;
  const [models, setModels] = useState<ScheduleVersion[]>([]);
  const [versionId, setVersionId] = useState('');
  const [startDate, setStartDate] = useState(() => new Date(+new Date(`${today}T00:00:00Z`) + 86400000).toISOString().slice(0, 10));
  const [initialPosition, setInitialPosition] = useState(0);
  const [previewFrom, setPreviewFrom] = useState(today);
  const [preview, setPreview] = useState<SchedulePreview | null>(null);
  const [error, setError] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    scheduleService.list().then(data => { if (active) setModels(data); })
      .catch(error => { if (active) setLoadError(scheduleError(error)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!previewFrom) return;
    let active = true;
    setPreview(null);
    setPreviewError('');
    scheduleService.preview(userId, previewFrom).then(data => { if (active) setPreview(data); })
      .catch(error => { if (active) setPreviewError(scheduleError(error)); });
    return () => { active = false; };
  }, [userId, previewFrom, revision]);

  const model = models.find(item => item.id === versionId);
  const weekday = (new Date(`${startDate}T00:00:00Z`).getUTCDay() + 6) % 7;
  const phase = model?.days.length === 2 ? initialPosition : weekday + initialPosition * 7;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    try {
      await scheduleService.assign(userId, { versionId, startDate, phase });
      setPreviewFrom(startDate);
      setRevision(value => value + 1);
      setMessage('Vínculo salvo. Confira as jornadas na prévia.');
    } catch (error) {
      setError(scheduleError(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {loading && <p role="status" className="text-sm text-slate-600">Carregando escalas…</p>}
      {loadError && <p role="alert" className="text-sm text-red-700">{loadError}</p>}
      {!loading && !loadError && !models.length && <p className="text-sm text-slate-600">Cadastre um modelo em <Link className="font-semibold text-blue-700 underline" to="/schedules">Escalas</Link> para criar um vínculo.</p>}
      {models.length > 0 && (
        <form onSubmit={submit}>
          <fieldset disabled={saving} className="grid items-end gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-1 text-sm font-semibold text-slate-700"><label htmlFor="employee-schedule">Escala</label>
              <select id="employee-schedule" className={field} required value={versionId} onChange={event => {
                setVersionId(event.target.value);
                setInitialPosition(0);
              }}>
                <option value="">Selecione</option>
                {models.map(item => <option key={item.id} value={item.id}>{item.name} · v{item.version}</option>)}
              </select>
            </div>
            <label className="space-y-1 text-sm font-semibold text-slate-700">Início da vigência
              <input className={field} type="date" required min={today} value={startDate} onChange={event => setStartDate(event.target.value)} />
            </label>
            {model && model.days.length !== 7 && (
              <div className="space-y-1 text-sm font-semibold text-slate-700"><label htmlFor="employee-schedule-phase">{model.days.length === 2 ? 'Primeiro dia' : 'Semana inicial'}</label>
                <select id="employee-schedule-phase" className={field} value={initialPosition} onChange={event => setInitialPosition(Number(event.target.value))}>
                  {model.days.length === 2 ? model.days.map((shift, index) => (
                    <option key={index} value={index}>Dia {index + 1} · {shift ? `${shift.start}–${shift.end}` : 'Folga'}</option>
                  )) : <><option value={0}>Semana A</option><option value={1}>Semana B</option></>}
                </select>
              </div>
            )}
            <button className="rounded-xl bg-blue-700 px-3 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60" disabled={!versionId || !startDate}>
              {saving ? 'Salvando…' : 'Vincular escala'}
            </button>
          </fieldset>
          <p className="mt-2 text-xs text-slate-600">A nova escala substitui a anterior a partir da data informada, até a próxima troca já programada.</p>
        </form>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="text-sm text-emerald-700">{message}</p>}

      <div className="flex flex-wrap items-end justify-between gap-2 border-t border-slate-200 pt-4">
        <h3 className="font-bold text-slate-800">Prévia de 28 dias</h3>
        <div className="flex flex-wrap items-end gap-2">
          <label className="space-y-1 text-sm font-semibold text-slate-700">A partir de
            <input className={field} type="date" value={previewFrom} onChange={event => setPreviewFrom(event.target.value)} />
          </label>
          <button type="button" disabled={!previewFrom} onClick={() => setRevision(value => value + 1)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-slate-50 disabled:opacity-60">
            Atualizar prévia
          </button>
        </div>
      </div>
      {!previewFrom && <p className="text-sm text-slate-600">Selecione a data inicial da prévia.</p>}
      {previewError && <p role="alert" className="text-sm text-red-700">{previewError}</p>}
      {previewFrom && !preview && !previewError && <p role="status" className="text-sm text-slate-600">Carregando a prévia…</p>}
      {preview && (
        <>
          <ul aria-label="Calendário da escala" className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
            {preview.days.map(day => {
              const { shift, excuse, assignmentId } = day;
              const overnight = shift && shift.end < shift.start;
              const text = excuse ? excuseLabel[excuse]
                : shift ? `${shift.start}–${shift.end}${overnight ? ' (+1 dia)' : ''}` : assignmentId ? 'Folga' : 'Sem escala';
              return (
                <li key={day.date} className={`min-w-0 rounded-lg border p-2 ${excuse ? 'border-violet-200 bg-violet-50' : shift ? 'border-blue-200 bg-blue-50' : 'border-slate-200 bg-slate-50'}`}>
                  <time dateTime={day.date} className="block text-xs font-medium text-slate-600">{labelDate.format(new Date(day.date))}</time>
                  <span className="block text-xs font-bold text-slate-800">{text}</span>
                  {shift?.breakStart && !excuse && <span className="block text-xs text-slate-600">Pausa {shift.breakStart}–{shift.breakEnd}</span>}
                </li>
              );
            })}
          </ul>
          <div>
            <h3 className="mb-2 font-bold text-slate-800">Histórico de vínculos</h3>
            {!preview.assignments.length && <p className="text-sm text-slate-600">Nenhum vínculo cadastrado.</p>}
            <ul className="divide-y divide-slate-100">
              {preview.assignments.map(item => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-3 py-2 text-sm">
                  <span className="font-semibold text-slate-700">{item.version.name} · v{item.version.version}</span>
                  <span className="text-slate-600">{dateLabel(item.startDate)}{item.endDate ? ` a ${dateLabel(item.endDate)}` : ' em diante'}</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

export default function UserSchedulePanel({ userId }: { userId: string }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <details>
        <summary className="cursor-pointer rounded font-bold text-slate-800">
          <CalendarRange aria-hidden size={18} className="mr-2 inline text-blue-700" /> Escala de trabalho
        </summary>
        <div className="mt-4">
          <ScheduleAssignment key={userId} userId={userId} />
        </div>
      </details>
    </section>
  );
}
