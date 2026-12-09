export type AccountId = string;

/** Таърифи ҳисоб: ном, нишона, ранг. Ҳисоби нестшуда archived мешавад ва дар таърих мемонад. */
export interface AccountDef {
  id: AccountId;
  name: string;
  icon: string;
  color: string;
  archived?: boolean;
  /** Фоизи ин ҳисоб аз ҳар даромад (реҷаи оддӣ). Ҳисоби асосӣ боқимондаро мегирад. */
  share?: number;
  /** Фоиз аз кадом ҳисоб ҷудо мешавад: ҳисоби дигар (аз он чи ба он мерасад); холӣ — аз ҳар даромад. */
  shareFrom?: AccountId;
}

/** Дарахти тақсим: фоиз нисбат ба волид; фоизи охирини гурӯҳ — боқимонда (то 100%). */
export type DistNode =
  | { id: string; type: 'group'; title: string; icon: string; percent: number; children: DistNode[] }
  | { id: string; type: 'account'; accountId: AccountId; percent: number };

export type Alloc = Record<AccountId, number>;

/** Фоизҳои версияи кӯҳна (танҳо барои гузариш ба дарахти нав). */
export interface Settings {
  charity: number;
  parents: number;
  future: number;
  fun: number;
  debt?: number;
  company: number;
  capital: number;
  bigDream: number;
}

export interface Income {
  id: number;
  title: string;
  amount: number;
  date: string;
  alloc: Alloc;
  /** «borrow» — қарзи гирифташуда, «loanBack» — баргардонидани қарзи додашуда: бе тақсими фоизӣ. */
  kind?: 'borrow' | 'loanBack';
  /** Санаи охирин таҳрир. */
  edited?: string;
  /** Манбаи даромад: «Музд», «Кори иловагӣ»… */
  source?: string;
  loanId?: number;
  debtId?: number;
}

export interface Expense {
  id: number;
  account: AccountId;
  title: string;
  amount: number;
  date: string;
  debtId?: number;
  dreamId?: number;
  loanId?: number;
  /** Категорияи хароҷот: «Транспорт», «Хӯрок»… */
  category?: string;
  /** Санаи охирин таҳрир. */
  edited?: string;
}

/** Қарзи додашуда: дигарон ба шумо қарздоранд. */
export interface Loan {
  id: number;
  person: string;
  amount: number;
  returned: number;
  /** Ҳисобе, ки аз он дода шуд ва маблағ ба ҳамон бармегардад. */
  account: AccountId;
  date: string;
  returnedAt?: string;
}

/** Қарзи бонкӣ: маблағи гирифташуда, фоизи солона, мӯҳлат (моҳ) ва усули ҳисоб. `Debt.amount` = ҷамъи супоридан. */
export interface DebtPlan {
  principal: number;
  rate: number;
  months: number;
  /** annuity — пардохти баробар; diff — дифференсиалӣ; actual — пардохти собити бонк, фоиз аз рӯзҳои воқеӣ ÷ 365. */
  method: 'annuity' | 'diff' | 'actual' | 'flat';
  /** flat — комиссияи яккарата: нархи мол (principal) + комиссия, ба пардохтҳои баробар тақсим мешавад. */
  commission?: number;
  /** Пардохти собити бонк (барои method = 'actual'). */
  payment?: number;
  /** Рӯзи супоридан дар моҳ (1–31). */
  payDay?: number;
  /** Агар рӯзи истироҳат афтад, ба душанбе гузаронида мешавад. */
  shiftWeekend?: boolean;
  /** Пардохтҳои дастӣ тағйирёфта (аз рӯи рақами пардохт): сана ва/ё маблағ. */
  overrides?: Record<number, { due?: string; payment?: number }>;
}

export interface Debt {
  id: number;
  title: string;
  amount: number;
  paid: number;
  /** Қарзи афзалиятнок: аввал пардохт мешавад. */
  priority?: boolean;
  /** Санаи пардохти пурра. */
  paidAt?: string;
  /** Санаи гирифтани қарз. */
  date?: string;
  /** Агар қарз бонкӣ бошад: супоридани ҳармоҳа бо фоиз. */
  plan?: DebtPlan;
  /**
   * Қарз бо асъори хориҷӣ: `amount`/`paid` — бо ҳамон асъор (масалан рубл), `rate` — чанд воҳиди асъори барнома дар 1 воҳиди ин асъор.
   * `Debt.amount` ва `Debt.paid` (бо асъори барнома) ҳамеша = fx.amount·rate ва fx.paid·rate.
   */
  fx?: { code: string; amount: number; paid: number; rate: number };
}

export interface Dream {
  id: number;
  title: string;
  kind: 'big' | 'small';
  target: number;
  /** Орзуи афзалиятнок: аввал харида мешавад. */
  priority?: boolean;
  /** Санаи харид ва нархи воқеӣ: орзуи харидашуда аз рӯйхат намеравад. */
  boughtAt?: string;
  paidPrice?: number;
  /** Санаи мақсад: то кай харидан мехоҳед. */
  deadline?: string;
  /** Акс (data URL, хурдшуда). */
  image?: string;
  /** Ранги орзу. */
  color?: string;
  /** Истинод ба мағоза / эзоҳ. */
  link?: string;
  note?: string;
  /** Ҳиссаи худкор аз ҳар даромади оддӣ (фоиз) ва ҳисоб, ки аз он гирифта мешавад. */
  incomeShare?: { percent: number; from: AccountId };
  /** Ҷамъкунии даврӣ: ҳар ҳафта / моҳ; «ladder» — бозии 52 ҳафта (маблағ ҳар дафъа k маротиба). */
  autoSave?: {
    amount: number;
    every: 'week' | 'month';
    from: AccountId;
    ladder?: boolean;
    /** Санаи оғоз ва охирин иҷро (санаи давр). */
    started: string;
    lastRun?: string;
    count: number;
  };
}

export interface Transfer {
  id: number;
  /** Санаи охирин таҳрир. */
  edited?: string;
  from: AccountId;
  to: AccountId;
  amount: number;
  date: string;
}

/** «system» — системаи Саидмурод Давлатов (ҳисобҳо ва фоизҳо); «free» — ҳисобҳои худи корбар бе фоиз. Агар нест — system. */
export type AppMode = 'system' | 'free';

/** Хароҷоти такрорӣ (иҷора, интернет, обуна): дар мӯҳлат барнома ёдрас мекунад ва бо тасдиқи шумо сабт мекунад. */
export interface Recurring {
  id: number;
  title: string;
  amount: number;
  account: AccountId;
  category?: string;
  every: 'day' | 'week' | 'month';
  /** Рӯзи моҳ, ки аз он ҳисоб мешавад (барои «ҳар моҳ»). */
  day?: number;
  /** Мӯҳлати навбатӣ (сана). */
  next: string;
}

/** Нақша / мақсади рӯз: сана, вақти аниқ (ихтиёрӣ), маблағ (ихтиёрӣ) ва огоҳинома. */
export interface Plan {
  id: number;
  title: string;
  /** Сана (YYYY-MM-DD). */
  date: string;
  /** Вақти аниқ (HH:MM): бе он огоҳинома нест. */
  time?: string;
  /** Маблағи мақсад (масалан барои иҷора). */
  amount?: number;
  /** Ба ҷои маблағ: фоизи даромади умумии рӯз, ки ҷудо мешавад (масалан 20 — «Для будущего»). */
  percent?: number;
  done?: boolean;
  doneAt?: string;
  /** Чанд дақиқа пеш огоҳӣ диҳад: -1 — бе огоҳинома; пешфарз 0 (дар худи вақт). */
  remind?: number;
  note?: string;
  /** Такрор: баъд аз иҷро нақшаи навбатӣ худкор месозад. */
  repeat?: 'day' | 'week' | 'month';
}

export interface State {
  plans?: Plan[];
  mode?: AppMode;
  /** Ҳисоби асосӣ: боқимондаи даромад (баъди ҷудо кардани фоизҳо) ба ин ҷо меравад. */
  mainAccount?: AccountId;
  /** Рамзи асъор (ISO): TJS — пешфарз. Ҳамаи маблағҳо дар ҳамин асъор нигоҳ дошта мешаванд. */
  currency?: string;
  recurring?: Recurring[];
  accounts: AccountDef[];
  tree: DistNode;
  incomes: Income[];
  expenses: Expense[];
  debts: Debt[];
  loans: Loan[];
  /** Категорияҳои хароҷоти худи корбар. */
  categories?: { name: string; icon: string }[];
  /** Манбаъҳои даромади худи корбар. */
  incomeSources?: { name: string; icon: string }[];
  dreams: Dream[];
  transfers: Transfer[];
  goals: Partial<Record<AccountId, number>>;
}
