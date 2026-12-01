import { useEffect, useRef } from 'react';
import { overlayApi } from './native';
import { activeCode, defOf } from './currency';
import { fmt, today } from './model';
import type { Plan, State } from './types';

export const REMIND_OPTIONS: { v: number; label: string }[] = [
  { v: 0, label: 'Дар худи вақт' },
  { v: 5, label: '5 дақиқа пеш' },
  { v: 15, label: '15 дақиқа пеш' },
  { v: 30, label: '30 дақиқа пеш' },
  { v: 60, label: '1 соат пеш' },
  { v: 1440, label: '1 рӯз пеш' },
  { v: -1, label: 'Бе огоҳинома' },
];

export const REPEAT_OPTIONS: { v: '' | 'day' | 'week' | 'month'; label: string }[] = [
  { v: '', label: 'Такрор нест' },
  { v: 'day', label: 'Ҳар рӯз' },
  { v: 'week', label: 'Ҳар ҳафта' },
  { v: 'month', label: 'Ҳар моҳ' },
];

export const addDaysIso = (iso: string, n: number) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d + n).toLocaleDateString('sv-SE');
};

/** Санаи такрорӣ: рӯз/ҳафта/моҳ. */
export function nextDate(iso: string, every: 'day' | 'week' | 'month'): string {
  if (every === 'day') return addDaysIso(iso, 1);
  if (every === 'week') return addDaysIso(iso, 7);
  const [y, m, d] = iso.split('-').map(Number);
  const last = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(d, last)).toLocaleDateString('sv-SE');
}

/** Лаҳзаи огоҳинома (мс) ё `null`, агар вақт нест ё огоҳинома хомӯш бошад. */
export function remindAt(p: Plan): number | null {
  if (!p.time || p.remind === -1) return null;
  const t = new Date(`${p.date}T${p.time}:00`).getTime();
  if (Number.isNaN(t)) return null;
  return t - (p.remind ?? 0) * 60_000;
}

/** Тартиб: аввал аз рӯи сана, баъд вақт (бе вақт — дар охири рӯз), баъд маблағ. */
export const byPlan = (a: Plan, b: Plan) =>
  a.date.localeCompare(b.date) || (a.time ?? '99:99').localeCompare(b.time ?? '99:99') || a.id - b.id;

export function planBody(p: Plan): string {
  const parts = [] as string[];
  if (p.time) parts.push(p.time);
  if (p.amount && p.amount > 0) parts.push(`${fmt(p.amount)} смн`);
  if (p.note) parts.push(p.note);
  return parts.join(' · ');
}

/** Дар Android огоҳиномаҳои оянда (то 90 рӯз) ба AlarmManager фиристода мешаванд; дар PWA — танҳо ҳангоми кушода будан. */
function nativeItems(plans: Plan[]) {
  const now = Date.now();
  return plans
    .filter(p => !p.done)
    .map(p => ({ p, at: remindAt(p) }))
    .filter((x): x is { p: Plan; at: number } => x.at !== null && x.at > now && x.at < now + 90 * 86_400_000)
    .sort((a, b) => a.at - b.at)
    .slice(0, 60)
    .map(({ p, at }) => ({ id: p.id, title: `⏰ ${p.title}`, body: planBody(p), at }));
}

const SEEN_KEY = 'darakhti:plan-seen';
const readSeen = (): number[] => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as number[]; } catch { return []; } };

/** Иҷозати огоҳинома (Android 13+ / браузер). */
export async function askNotifyPermission(): Promise<void> {
  try {
    const api = overlayApi();
    if (api) { await api.requestNotifications(); return; }
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') await Notification.requestPermission();
  } catch { /* ignore */ }
}

/** Огоҳиномаҳои нақшаҳо: Android — AlarmManager (ҳатто вақте барнома пӯшида аст); PWA — дар дохили барнома ва Notification API. */
export function usePlanReminders(state: State, onToast: (m: string) => void) {
  const plans = state.plans;
  const toast = useRef(onToast);
  toast.current = onToast;

  useEffect(() => {
    const api = overlayApi();
    if (!api) return;
    const t = setTimeout(() => { void api.setPlans({ items: nativeItems(plans ?? []) }).catch(() => undefined); }, 400);
    return () => clearTimeout(t);
  }, [plans]);

  // Мақсадҳои пулӣ (то пагоҳ) — барои блоки маблағи «Яндекс Про»: пахш кардани маблағ рӯйхатро мекушояд
  useEffect(() => {
    const api = overlayApi();
    if (!api) return;
    const t0 = today();
    const t1 = addDaysIso(t0, 1);
    const items = (plans ?? [])
      .filter(p => !p.done && (p.amount ?? 0) > 0 && p.date <= t1)
      .sort(byPlan)
      .slice(0, 12)
      .map(p => ({ title: p.title, amount: p.amount ?? 0, text: fmt(p.amount ?? 0), date: p.date, tomorrow: p.date === t1, late: p.date < t0 }));
    const t = setTimeout(() => { void api.setGoals({ unit: defOf(activeCode()).label, items }).catch(() => undefined); }, 400);
    return () => clearTimeout(t);
  }, [plans, state.currency]);

  useEffect(() => {
    if (overlayApi()) return;
    const tick = () => {
      const now = Date.now();
      const seen = readSeen();
      let changed = false;
      for (const p of plans ?? []) {
        if (p.done) continue;
        const at = remindAt(p);
        if (at === null || at > now || now - at > 10 * 60_000 || seen.includes(p.id * 10 + (p.remind ?? 0) % 10)) continue;
        seen.push(p.id * 10 + (p.remind ?? 0) % 10);
        changed = true;
        toast.current(`⏰ ${p.title}${p.time ? ` · ${p.time}` : ''}`);
        try {
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification(`⏰ ${p.title}`, { body: planBody(p), tag: `plan-${p.id}` });
          }
        } catch { /* ignore */ }
      }
      if (changed) { try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen.slice(-200))); } catch { /* ignore */ } }
    };
    tick();
    const id = setInterval(tick, 20_000);
    return () => clearInterval(id);
  }, [plans]);
}

export const todayPlans = (state: State) => (state.plans ?? []).filter(p => p.date === today() && !p.done);
