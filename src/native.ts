import { Capacitor, registerPlugin } from '@capacitor/core';

/** Пули барномаи Android (Capacitor): дар браузер/PWA ҳамеша `null`. Плагини «Overlay» — тугмаи шино болои барномаҳо. */
export interface OverlayApi {
  canDraw(): Promise<{ value: boolean }>;
  requestPermission(): Promise<void>;
  start(): Promise<void>;
  stop(): Promise<void>;
  isRunning(): Promise<{ value: boolean }>;
  takePending(): Promise<{ value: string }>;
  /** Номи барномаи кушодашуда дар болои экран: иҷозати «Дастрасӣ ба маълумоти истифода». */
  hasUsageAccess(): Promise<{ value: boolean }>;
  requestUsageAccess(): Promise<void>;
  setAppName(o: { enabled: boolean }): Promise<void>;
  isAppName(): Promise<{ value: boolean }>;
  /** Маблағи имрӯзаи «Яндекс Про»: хидмати дастрасӣ (AccessibilityService), танҳо барои ҳамин барнома. */
  hasScreenReader(): Promise<{ value: boolean }>;
  requestScreenReader(): Promise<void>;
  setYandex(o: { enabled: boolean }): Promise<void>;
  setYandexFees(o: { yandex: string; park: string }): Promise<void>;
  /** Вақти кор: лимит ва истироҳат (соат); ҳолат аз диалогҳо ва ранги тугмаи ⏻. */
  setWorkLimits(o: { limit: string; rest: string }): Promise<void>;
  resetWork(): Promise<void>;
  /** Огоҳиномаҳои нақшаҳо: рӯйхати лаҳзаҳо (мс) ба AlarmManager; иҷозати огоҳинома (Android 13+). */
  setPlans(o: { items: { id: number; title: string; body: string; at: number }[] }): Promise<void>;
  requestNotifications(): Promise<void>;
  /** «Вывод средств» дар Яндекс Про: маблағи «Поступит вам» (як маротиба). */
  takeWithdrawals(): Promise<{ items: { id: number; amount: number; at: number }[] }>;
  /** Мақсадҳои пулии нақшаҳо (имрӯз/пагоҳ) барои блоки маблағи Яндекс Про. */
  setGoals(o: { unit: string; items: { id: number; title: string; amount: number; percent: number; text: string; date: string; done: boolean }[] }): Promise<void>;
  /** Мақсадҳое, ки даромади имрӯза онҳоро пӯшонд (дар Яндекс Про): нақшаҳо иҷрошуда мешаванд. */
  takeGoalsDone(): Promise<{ ids: number[] }>;
  getYandex(): Promise<{ wkYaLeft: string; wkSync: number; wkState: string; wkWorked: number; wkSince: number; wkLimit: string; wkRest: string; power: string; feeYa: string; feePark: string; last: string; enabled: boolean; amount: string; date: string; events: number; items: number; texts: string; ypPkg: string; curPkg: string; curName: string; price: string }>;
}

let cached: OverlayApi | null | undefined;

/**
 * Тугмаи шино: танҳо дар APK-и Android. `registerPlugin` аз @capacitor/core (ҷузъи бастаи сайт) гирифта мешавад:
 * пули нативӣ дар саҳифаи дурдаст танҳо `window.Capacitor`-ро медиҳад, на `registerPlugin`-ро.
 */
export function overlayApi(): OverlayApi | null {
  if (cached !== undefined) return cached;
  try {
    cached = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android' ? registerPlugin<OverlayApi>('Overlay') : null;
  } catch { cached = null; }
  return cached;
}
