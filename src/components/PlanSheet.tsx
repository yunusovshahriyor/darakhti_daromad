import { FormEvent, useState } from 'react';
import { REMIND_OPTIONS, REPEAT_OPTIONS, addDaysIso, askNotifyPermission } from '../plans';
import { today, uid } from '../model';
import type { Plan } from '../types';
import type { Props } from '../views/props';
import DatePickerSheet from './DatePickerSheet';
import Field from './Field';
import Sheet from './Sheet';

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
export function planDateText(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const t = today();
  const short = `${d} ${MONTHS[m - 1]}.`;
  if (iso === t) return `Имрӯз, ${short}`;
  if (iso === addDaysIso(t, 1)) return `Пагоҳ, ${short}`;
  if (iso === addDaysIso(t, -1)) return `Дирӯз, ${short}`;
  return y === Number(t.slice(0, 4)) ? short : `${short} ${y}`;
}

/** Нақшаи нав ё таҳрири нақша: ном, сана, вақти аниқ, маблағ, огоҳинома, такрор. */
export default function PlanSheet({ setState, plan, initialDate, onClose, onToast }: Props & {
  plan?: Plan;
  initialDate?: string;
  onClose: () => void;
  onToast: (m: string) => void;
}) {
  const [title, setTitle] = useState(plan?.title ?? '');
  const [date, setDate] = useState(plan?.date ?? initialDate ?? today());
  const [time, setTime] = useState(plan?.time ?? '');
  const [amount, setAmount] = useState(plan?.amount ? String(plan.amount).replace('.', ',') : '');
  const [byPct, setByPct] = useState(!!plan?.percent);
  const [percent, setPercent] = useState(plan?.percent ? String(plan.percent).replace('.', ',') : '');
  const [note, setNote] = useState(plan?.note ?? '');
  const [remind, setRemind] = useState<number>(plan?.remind ?? 0);
  const [repeat, setRepeat] = useState<'' | 'day' | 'week' | 'month'>(plan?.repeat ?? '');
  const [picking, setPicking] = useState(false);

  const amt = byPct ? 0 : parseFloat(amount.replace(/\s/g, '').replace(',', '.')) || 0;
  const pct = byPct ? Math.min(100, parseFloat(percent.replace(',', '.')) || 0) : 0;

  const save = (e: FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    const next: Plan = {
      id: plan?.id ?? uid(), title: t, date,
      ...(time ? { time } : {}),
      ...(amt > 0 ? { amount: amt } : {}),
      ...(pct > 0 ? { percent: pct } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
      ...(time && remind !== 0 ? { remind } : {}),
      ...(repeat ? { repeat } : {}),
      ...(plan?.done ? { done: true, doneAt: plan.doneAt } : {}),
    };
    setState(s => ({
      ...s,
      plans: plan ? (s.plans ?? []).map(p => (p.id === plan.id ? next : p)) : [...(s.plans ?? []), next],
    }));
    if (time && remind !== -1) void askNotifyPermission();
    onToast(plan ? 'Нақша нав шуд ✓' : time && remind !== -1 ? `Нақша илова шуд ✓ · огоҳинома ${time}` : 'Нақша илова шуд ✓');
    onClose();
  };

  const remove = () => {
    if (!plan) return;
    setState(s => ({ ...s, plans: (s.plans ?? []).filter(p => p.id !== plan.id) }));
    onToast('Нақша нест шуд');
    onClose();
  };

  return (
    <Sheet title={plan ? 'Таҳрири нақша' : 'Нақшаи нав'} onClose={onClose} tall>
      <form onSubmit={save}>
        <Field label="Чӣ кор кардан лозим?">
          <input value={title} onChange={e => setTitle(e.target.value)} autoFocus={!plan}
            placeholder="Масалан, пардохти иҷора ё гирифтани ҳуҷҷатҳо" required />
        </Field>

        <div className="plan-days">
          {[0, 1, 2].map(n => {
            const iso = addDaysIso(today(), n);
            return <button key={n} type="button" className={date === iso ? 'qa on' : 'qa'} onClick={() => setDate(iso)}>{['Имрӯз', 'Пагоҳ', 'Пасфардо'][n]}</button>;
          })}
          <button type="button" className="qa" onClick={() => setPicking(true)}>📅 {planDateText(date)}</button>
        </div>

        <div className="plan-row2">
          <Field label="Соат (ихтиёрӣ)">
            <input type="time" value={time} onChange={e => setTime(e.target.value)} />
          </Field>
          {byPct ? (
            <Field label="Фоиз аз даромад, % (ихтиёрӣ)">
              <input value={percent} inputMode="decimal" placeholder="20"
                onChange={e => setPercent(e.target.value.replace(/[^\d.,]/g, ''))} />
            </Field>
          ) : (
            <Field label="Маблағ, смн (ихтиёрӣ)">
              <input value={amount} inputMode="decimal" placeholder="0"
                onChange={e => setAmount(e.target.value.replace(/[^\d.,\s]/g, ''))} />
            </Field>
          )}
        </div>
        <div className="plan-days">
          <button type="button" className={!byPct ? 'qa on' : 'qa'} onClick={() => setByPct(false)}>Маблағи собит</button>
          <button type="button" className={byPct ? 'qa on' : 'qa'} onClick={() => setByPct(true)}>% аз даромади рӯз</button>
        </div>
        {byPct && <p className="note">Масалан «Для будущего» 20%: аз даромади умумии рӯз 20% ҷудо мешавад. Маблағ дар Яндекс Про худкор ҳисоб мешавад.</p>}
        {time && <button type="button" className="plan-clear" onClick={() => setTime('')}>Вақтро тоза кардан</button>}

        {time ? (
          <div className="field">
            <span>Огоҳинома</span>
            <div className="plan-chips">
              {REMIND_OPTIONS.map(o => (
                <button key={o.v} type="button" className={remind === o.v ? 'qa on' : 'qa'} onClick={() => setRemind(o.v)}>{o.label}</button>
              ))}
            </div>
          </div>
        ) : (
          <p className="note">Агар соати аниқ нишон диҳед, дар ҳамон вақт огоҳинома меояд.</p>
        )}

        <div className="field">
          <span>Такрор</span>
          <div className="plan-chips">
            {REPEAT_OPTIONS.map(o => (
              <button key={o.v || 'none'} type="button" className={repeat === o.v ? 'qa on' : 'qa'} onClick={() => setRepeat(o.v)}>{o.label}</button>
            ))}
          </div>
        </div>

        <Field label="Эзоҳ (ихтиёрӣ)">
          <input value={note} onChange={e => setNote(e.target.value)} placeholder="Ҷой, телефон, тафсилот…" />
        </Field>

        <button className="btn big" type="submit" disabled={!title.trim()}>{plan ? 'Захира кардан' : 'Илова кардан'}</button>
        {plan && <button className="btn danger" type="button" onClick={remove}>Нест кардан</button>}
      </form>
      {picking && <DatePickerSheet value={date} onSelect={setDate} onClose={() => setPicking(false)} />}
    </Sheet>
  );
}
