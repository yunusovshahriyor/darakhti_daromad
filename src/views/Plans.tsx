import { useMemo, useState } from 'react';
import Empty from '../components/Empty';
import Fab from '../components/Fab';
import PlanSheet, { planDateText } from '../components/PlanSheet';
import SwipeRow from '../components/SwipeRow';
import { byPlan, nextDate } from '../plans';
import { fmt, today, uid } from '../model';
import type { Plan } from '../types';
import type { Props } from './props';

/** Корҳо ва мақсадҳои рӯзона: нақша бо сана, вақти аниқ, маблағ ва огоҳинома. */
export default function Plans({ state, setState, onToast }: Props & { onToast: (m: string) => void }) {
  const [edit, setEdit] = useState<Plan | null | undefined>(undefined); // undefined — баста, null — нав
  const [showDone, setShowDone] = useState(false);
  const plans = state.plans ?? [];
  const t = today();

  const { overdue, groups, done } = useMemo(() => {
    const open = plans.filter(p => !p.done).sort(byPlan);
    const overdue = open.filter(p => p.date < t);
    const upcoming = open.filter(p => p.date >= t);
    const groups: { date: string; items: Plan[] }[] = [];
    for (const p of upcoming) {
      const g = groups[groups.length - 1];
      if (g && g.date === p.date) g.items.push(p); else groups.push({ date: p.date, items: [p] });
    }
    const done = plans.filter(p => p.done).sort((a, b) => (b.doneAt ?? b.date).localeCompare(a.doneAt ?? a.date)).slice(0, 30);
    return { overdue, groups, done };
  }, [plans, t]);

  const toggle = (p: Plan) => {
    setState(s => {
      const list = s.plans ?? [];
      const mark = list.map(x => (x.id === p.id ? (x.done ? { ...x, done: false, doneAt: undefined } : { ...x, done: true, doneAt: today() }) : x));
      // Нақшаи такрорӣ: баъд аз иҷро нусхаи навбатӣ сохта мешавад
      if (!p.done && p.repeat) {
        const nd = nextDate(p.date, p.repeat);
        if (!list.some(x => x.title === p.title && x.date === nd && !x.done)) {
          const { done: _d, doneAt: _a, id: _i, ...rest } = p;
          return { ...s, plans: [...mark, { ...rest, id: uid(), date: nd }] };
        }
      }
      return { ...s, plans: mark };
    });
    if (!p.done) onToast('Иҷро шуд ✓');
  };

  const row = (p: Plan, late = false) => (
    <SwipeRow key={p.id} onDelete={() => { setState(s => ({ ...s, plans: (s.plans ?? []).filter(x => x.id !== p.id) })); onToast('Нақша нест шуд'); }}>
      <div className={`plan-item${p.done ? ' done' : ''}${late ? ' late' : ''}`}>
        <button className="plan-check" aria-label={p.done ? 'Иҷро нашуда' : 'Иҷро шуд'} onClick={() => toggle(p)}>{p.done ? '✓' : ''}</button>
        <button className="plan-main" onClick={() => setEdit(p)}>
          <b>{p.title}</b>
          <small>
            {late ? `${planDateText(p.date)} · ` : ''}
            {p.time ? `⏰ ${p.time}` : 'Тамоми рӯз'}
            {p.remind !== undefined && p.remind !== -1 && p.time && p.remind > 0 ? ` (огоҳӣ ${p.remind >= 1440 ? '1 рӯз' : p.remind >= 60 ? `${p.remind / 60} соат` : `${p.remind} дақ.`} пеш)` : ''}
            {p.repeat ? ' · 🔁' : ''}
            {p.note ? ` · ${p.note}` : ''}
          </small>
        </button>
        {p.amount ? <b className="plan-amt">{fmt(p.amount)} смн</b> : null}
      </div>
    </SwipeRow>
  );

  const total = (items: Plan[]) => items.reduce((s, p) => s + (p.amount ?? 0), 0);
  const openCount = plans.filter(p => !p.done).length;

  return (
    <>
      <p className="note">Корҳо ва мақсадҳои рӯзро нависед. Агар соати аниқ нишон диҳед, дар ҳамон вақт огоҳинома меояд. Бо суфтан ба чап нақшаро нест мекунед.</p>

      {openCount === 0 && done.length === 0 && (
        <Empty icon="🗓" text="Ҳоло нақша нест. Бо тугмаи «+» аввалин мақсад ё корро илова кунед: масалан «Иҷора 1500», «Соати 09:00 ҳуҷҷатҳо»." />
      )}

      {overdue.length > 0 && (
        <>
          <h3 className="group-title"><span>⚠️ Иҷро нашуда</span><small>{overdue.length}</small></h3>
          <div className="plan-list">{overdue.map(p => row(p, true))}</div>
        </>
      )}

      {groups.map(g => (
        <div key={g.date}>
          <h3 className="group-title">
            <span>{planDateText(g.date)}</span>
            <small>{total(g.items) > 0 ? `${g.items.length} · ${fmt(total(g.items))} смн` : g.items.length}</small>
          </h3>
          <div className="plan-list">{g.items.map(p => row(p))}</div>
        </div>
      ))}

      {done.length > 0 && (
        <>
          <button className="plan-done-toggle" onClick={() => setShowDone(v => !v)}>
            {showDone ? '▾' : '▸'} Иҷрошуда ({done.length})
          </button>
          {showDone && <div className="plan-list">{done.map(p => row(p))}</div>}
        </>
      )}

      <Fab onClick={() => setEdit(null)} label="Нақшаи нав" />
      {edit !== undefined && (
        <PlanSheet state={state} setState={setState} plan={edit ?? undefined} onClose={() => setEdit(undefined)} onToast={onToast} />
      )}
    </>
  );
}
