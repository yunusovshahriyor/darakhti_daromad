import { FormEvent, useMemo, useState } from 'react';
import PlanSheet, { planDateText } from '../components/PlanSheet';
import SwipeRow from '../components/SwipeRow';
import { addDaysIso, byPlan, markDone } from '../plans';
import { fmt, today, uid } from '../model';
import type { Plan } from '../types';
import type { Props } from './props';

const WD = ['Як', 'Дш', 'Сш', 'Чш', 'Пш', 'Ҷм', 'Шб'];
const DAYS = 14;

/** «09:30 Ҳуҷҷатҳо 1500» → вақт, ном ва маблағ (ҳамагӣ ихтиёрӣ). */
function parseQuick(text: string): { title: string; time?: string; amount?: number; percent?: number } {
  let t = text.trim();
  let time: string | undefined;
  let amount: number | undefined;
  let percent: number | undefined;
  const pc = t.match(/(\d+(?:[.,]\d+)?)\s*%/);
  if (pc) { const v = parseFloat(pc[1].replace(',', '.')); if (v > 0 && v <= 100) { percent = v; t = (t.slice(0, pc.index) + ' ' + t.slice((pc.index ?? 0) + pc[0].length)).replace(/\s+/g, ' ').trim(); } }
  const m = t.match(/^(\d{1,2})[:.](\d{2})\s+/);
  if (m && +m[1] < 24 && +m[2] < 60) { time = `${m[1].padStart(2, '0')}:${m[2]}`; t = t.slice(m[0].length); }
  const a = percent ? null : t.match(/\s(\d[\d\s]*(?:[.,]\d+)?)\s*(?:смн|₽|р\.?|руб\.?|с)?$/i);
  if (a) { const v = parseFloat(a[1].replace(/\s/g, '').replace(',', '.')); if (v >= 10) { amount = v; t = t.slice(0, a.index).trim(); } }
  return { title: t, time, amount, percent };
}

/** Корҳо ва мақсадҳои рӯзона: рӯзро интихоб кунед, корро зуд илова кунед, бо як пахш иҷро кунед. */
export default function Plans({ state, setState, onToast }: Props & { onToast: (m: string) => void }) {
  const t0 = today();
  const [sel, setSel] = useState(t0);
  const [edit, setEdit] = useState<Plan | null | undefined>(undefined); // undefined — баста, null — нав
  const [quick, setQuick] = useState('');
  const [lateOpen, setLateOpen] = useState(false);
  const plans = state.plans ?? [];

  const days = useMemo(() => Array.from({ length: DAYS }, (_, i) => addDaysIso(t0, i)), [t0]);
  const openCount = (iso: string) => plans.filter(p => p.date === iso && !p.done).length;
  const late = useMemo(() => plans.filter(p => !p.done && p.date < t0).sort(byPlan), [plans, t0]);
  const day = useMemo(() => plans.filter(p => p.date === sel).sort(byPlan), [plans, sel]);
  const pending = day.filter(p => !p.done);
  const finished = day.filter(p => p.done);
  const sum = (l: Plan[]) => l.reduce((s, p) => s + (p.amount ?? 0), 0);
  const pct = day.length ? Math.round((finished.length / day.length) * 100) : 0;
  const money = sum(day);
  const moneyDone = sum(finished);

  const toggle = (p: Plan) => {
    setState(s => ({ ...s, plans: markDone(s.plans ?? [], p.id, !p.done) }));
    if (!p.done) onToast('Иҷро шуд ✓');
  };
  const remove = (p: Plan) => { setState(s => ({ ...s, plans: (s.plans ?? []).filter(x => x.id !== p.id) })); onToast('Нақша нест шуд'); };

  const addQuick = (e: FormEvent) => {
    e.preventDefault();
    const q = parseQuick(quick);
    if (!q.title) return;
    const plan: Plan = { id: uid(), title: q.title, date: sel, ...(q.time ? { time: q.time } : {}), ...(q.amount ? { amount: q.amount } : {}), ...(q.percent ? { percent: q.percent } : {}) };
    setState(s => ({ ...s, plans: [...(s.plans ?? []), plan] }));
    setQuick('');
    onToast(q.time ? `Илова шуд ✓ · огоҳинома ${q.time}` : 'Илова шуд ✓');
  };

  const card = (p: Plan, isLate = false) => (
    <SwipeRow key={p.id} onDelete={() => remove(p)}>
      <div className={`pl-card${p.done ? ' done' : ''}${isLate ? ' late' : ''}`}>
        <button className="pl-check" aria-label={p.done ? 'Иҷро нашуда' : 'Иҷро шуд'} onClick={() => toggle(p)}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
        </button>
        <button className="pl-body" onClick={() => setEdit(p)}>
          <span className="pl-title">{p.title}</span>
          <span className="pl-meta">
            {isLate && <i className="pl-chip bad">{planDateText(p.date)}</i>}
            {p.time && <i className="pl-chip time">⏰ {p.time}</i>}
            {p.repeat && <i className="pl-chip">↻ {p.repeat === 'day' ? 'ҳар рӯз' : p.repeat === 'week' ? 'ҳар ҳафта' : 'ҳар моҳ'}</i>}
            {p.note && <i className="pl-note">{p.note}</i>}
          </span>
        </button>
        {p.percent ? <span className="pl-amt">{fmt(p.percent)}<small>%</small></span> : p.amount ? <span className="pl-amt">{fmt(p.amount)}<small> смн</small></span> : null}
      </div>
    </SwipeRow>
  );

  const isToday = sel === t0;

  return (
    <div className="pl-page">
      <section className="pl-hero">
        <div className="pl-hero-top">
          <div>
            <small>{isToday ? 'Имрӯз' : 'Рӯзи интихобшуда'}</small>
            <b>{planDateText(sel).replace(/^(Имрӯз|Пагоҳ|Дирӯз), /, '')}</b>
          </div>
          <div className="pl-count"><b>{finished.length}</b><span>/ {day.length}</span></div>
        </div>
        <div className="pl-bar"><i style={{ width: `${pct}%` }} /></div>
        <div className="pl-hero-foot">
          <span>{day.length === 0 ? 'Рӯз холӣ аст' : pending.length === 0 ? '🎉 Ҳамаи корҳо иҷро шуд' : `${pending.length} кор монд`}</span>
          {money > 0 && <span>{fmt(moneyDone)} / {fmt(money)} смн</span>}
        </div>
      </section>

      <div className="pl-strip" role="tablist">
        {days.map(iso => {
          const [y, m, d] = iso.split('-').map(Number);
          const n = openCount(iso);
          return (
            <button key={iso} className={`pl-day${iso === sel ? ' on' : ''}${iso === t0 ? ' now' : ''}`} onClick={() => setSel(iso)} role="tab" aria-selected={iso === sel}>
              <small>{WD[new Date(y, m - 1, d).getDay()]}</small>
              <b>{d}</b>
              <i className={n ? 'dot' : 'dot off'}>{n || ''}</i>
            </button>
          );
        })}
      </div>

      <form className="pl-quick" onSubmit={addQuick}>
        <input value={quick} onChange={e => setQuick(e.target.value)} placeholder="Кори нав… (09:00 Ном 1500)" enterKeyHint="done" />
        <button type="submit" className="pl-add" disabled={!quick.trim()} aria-label="Илова кардан">+</button>
        <button type="button" className="pl-more" onClick={() => setEdit(null)} aria-label="Бо тафсилот">⋯</button>
      </form>

      {late.length > 0 && (
        <div className="pl-late">
          <button className="pl-late-head" onClick={() => setLateOpen(v => !v)}>
            <span>⚠️ Иҷро нашуда: {late.length}</span>
            <span className={lateOpen ? 'chev open' : 'chev'}>›</span>
          </button>
          {lateOpen && <div className="pl-list">{late.map(p => card(p, true))}</div>}
        </div>
      )}

      {pending.length > 0 && <div className="pl-list">{pending.map(p => card(p))}</div>}

      {day.length === 0 && (
        <div className="pl-empty">
          <span>🗓</span>
          <b>{isToday ? 'Имрӯз ҳанӯз кор нест' : 'Барои ин рӯз кор нест'}</b>
          <small>Дар сатри боло нависед ва «+»-ро пахш кунед. Бо соат («09:00 …») огоҳинома меояд.</small>
        </div>
      )}

      {finished.length > 0 && (
        <>
          <h3 className="pl-sub">Иҷрошуда</h3>
          <div className="pl-list">{finished.map(p => card(p))}</div>
        </>
      )}

      {edit !== undefined && (
        <PlanSheet state={state} setState={setState} plan={edit ?? undefined} initialDate={sel} onClose={() => setEdit(undefined)} onToast={onToast} />
      )}
    </div>
  );
}
