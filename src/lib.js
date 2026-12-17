// ---------- Biçimlendirme ----------
export const fmt = (n) =>
  (Number(n) || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';
export const fmtPct = (n, d = 1) =>
  '%' + (Number(n) || 0).toLocaleString('tr-TR', { maximumFractionDigits: d });
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export const num = (v) => {
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};
export const clampDay = (v) => Math.min(31, Math.max(1, Math.round(num(v)) || 1));

export const CATEGORIES = ['Kira/Barınma', 'Faturalar', 'Abonelikler', 'Eğitim/Sağlık', 'Ulaşım', 'Diğer'];
export const CATEGORY_TONE = {
  'Kira/Barınma': 'indigo',
  Faturalar: 'amber',
  Abonelikler: 'violet',
  'Eğitim/Sağlık': 'emerald',
  Ulaşım: 'sky',
  Diğer: 'slate',
};

// ---------- Tarih ----------
export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const todayStr = () => {
  const d = new Date();
  return `${monthKey(d)}-${String(d.getDate()).padStart(2, '0')}`;
};
const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();

/** Bir "ayın günü" için sonraki ödeme tarihi ve kalan gün. Bu ay ödendiyse sonraki aya geçer. */
export function dueInfo(day, paidMonth, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const paid = paidMonth === monthKey(now);
  const m = now.getMonth() + (paid ? 1 : 0);
  const yy = now.getFullYear() + Math.floor(m / 12);
  const mm = ((m % 12) + 12) % 12;
  const date = new Date(yy, mm, Math.min(day, daysIn(yy, mm)));
  const days = Math.round((date - today) / 86400000);
  return { date, days, paid, overdue: !paid && days < 0 };
}
export const dayLabel = (days) =>
  days < 0 ? `${-days} gün gecikti` : days === 0 ? 'Bugün' : days === 1 ? 'Yarın' : `${days} gün kaldı`;
export const fmtDate = (d) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
export const addMonthsLabel = (n) => {
  const d = new Date();
  d.setMonth(d.getMonth() + n);
  return d.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
};

// ---------- Kart hesapları ----------
export const minAuto = (c) => (Number(c.debt) || 0) * (c.limit <= 50000 ? 0.2 : 0.4);
export const cardMin = (c) =>
  Math.min(c.debt, c.minAuto === false ? Number(c.minPayment) || 0 : minAuto(c));
export const cardPayment = (c, mode) => (mode === 'full' ? c.debt : cardMin(c));
export const usage = (c) => (c.limit > 0 ? (c.debt / c.limit) * 100 : 0);
export const usageTone = (p) => (p > 80 ? 'rose' : p >= 50 ? 'amber' : 'emerald');

// ---------- Toplamlar ----------
export function totals(s) {
  const activeLoans = s.loans.filter((l) => l.remainingInst > 0);
  const limit = s.cards.reduce((a, c) => a + c.limit, 0);
  const cardDebt = s.cards.reduce((a, c) => a + c.debt, 0);
  const loanDebt = s.loans.reduce((a, l) => a + l.remaining, 0);
  const loanMonthly = activeLoans.reduce((a, l) => a + l.installment, 0);
  const cardMonthly = s.cards.reduce((a, c) => a + cardPayment(c, s.cardMode), 0);
  const expMonthly = s.expenses.reduce((a, e) => a + e.amount, 0);
  const outflow = loanMonthly + cardMonthly + expMonthly;
  const free = s.income - outflow;
  const ratio = s.income > 0 ? (outflow / s.income) * 100 : 0;
  return {
    limit,
    available: s.cards.reduce((a, c) => a + Math.max(0, c.limit - c.debt), 0),
    cardDebt,
    loanDebt,
    totalDebt: cardDebt + loanDebt,
    loanMonthly,
    cardMonthly,
    expMonthly,
    outflow,
    free,
    ratio,
  };
}

// ---------- Yaklaşan ödemeler ve uyarılar ----------
export function buildItems(s, now = new Date()) {
  const items = [];
  s.cards.forEach((c) => {
    if (c.debt <= 0) return;
    const di = dueInfo(c.dueDay, c.paidMonth, now);
    if (di.paid) return;
    items.push({ key: 'c' + c.id, type: 'card', id: c.id, title: c.name, label: 'Kredi Kartı', tone: 'violet', amount: cardPayment(c, s.cardMode), ...di });
  });
  s.loans.forEach((l) => {
    if (l.remainingInst <= 0) return;
    const di = dueInfo(l.payDay, l.paidMonth, now);
    if (di.paid) return;
    items.push({ key: 'l' + l.id, type: 'loan', id: l.id, title: l.name, label: 'Kredi Taksiti', tone: 'sky', amount: l.installment, ...di });
  });
  s.expenses.forEach((e) => {
    const di = dueInfo(e.day, e.paidMonth, now);
    if (di.paid) return;
    items.push({ key: 'e' + e.id, type: 'expense', id: e.id, title: e.name, label: e.category, tone: CATEGORY_TONE[e.category] || 'slate', amount: e.amount, ...di });
  });
  return items.sort((a, b) => a.date - b.date);
}

export function buildAlerts(s, now = new Date()) {
  const items = buildItems(s, now);
  const th = s.settings.threshold;
  return {
    overdue: items.filter((i) => i.overdue),
    urgent: items.filter((i) => !i.overdue && i.days <= th),
    highUsage: s.cards.filter((c) => usage(c) > 80 || usage(c) === 80).filter((c) => c.limit > 0),
  };
}
export const alertCount = (a) => a.overdue.length + a.urgent.length + a.highUsage.length;

// ---------- Borç kapatma simülasyonu ----------
export function buildDebts(s) {
  const d = [];
  s.cards
    .filter((c) => c.debt > 0)
    .forEach((c) =>
      d.push({
        id: c.id, name: c.name, kind: 'Kart', balance: c.debt, rate: c.rate,
        fixedMin: c.minAuto === false ? Number(c.minPayment) || 0 : null,
        pct: c.limit <= 50000 ? 0.2 : 0.4,
      })
    );
  s.loans
    .filter((l) => l.remaining > 0)
    .forEach((l) => d.push({ id: l.id, name: l.name, kind: 'Kredi', balance: l.remaining, rate: l.rate, installment: l.installment }));
  return d;
}

export function simulate(debts, extra, strategy) {
  const ds = debts.map((d) => ({ ...d, bal: d.balance, closed: null }));
  const minOf = (d) => {
    if (d.installment != null) return Math.min(d.installment, d.bal);
    if (d.fixedMin != null) return Math.min(d.fixedMin, d.bal);
    return Math.min(d.bal, d.bal * d.pct);
  };
  const budget = ds.reduce((a, d) => a + minOf(d), 0) + extra;
  const sum = () => ds.reduce((a, d) => a + d.bal, 0);
  const series = [{ m: 0, total: sum() }];
  let interest = 0;
  let m = 0;
  while (ds.some((d) => d.bal > 0.005) && m < 600) {
    m++;
    ds.forEach((d) => {
      if (d.bal > 0) {
        const i = (d.bal * d.rate) / 100;
        d.bal += i;
        interest += i;
      }
    });
    let left = budget;
    ds.forEach((d) => {
      if (d.bal > 0) {
        const p = Math.min(minOf(d), left);
        d.bal -= p;
        left -= p;
      }
    });
    const order = ds
      .filter((d) => d.bal > 0.005)
      .sort(strategy === 'snow' ? (a, b) => a.bal - b.bal : (a, b) => b.rate - a.rate || a.bal - b.bal);
    for (const d of order) {
      if (left <= 0) break;
      const p = Math.min(d.bal, left);
      d.bal -= p;
      left -= p;
    }
    ds.forEach((d) => {
      if (d.closed == null && d.bal <= 0.005) {
        d.bal = 0;
        d.closed = m;
      }
    });
    series.push({ m, total: sum() });
  }
  return {
    months: m,
    finished: !ds.some((d) => d.bal > 0.005),
    interest,
    series,
    roadmap: ds.filter((d) => d.closed != null).sort((a, b) => a.closed - b.closed),
  };
}

// ---------- Bildirimler ----------
export async function sendNotification(title, body) {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png' });
      return;
    }
  } catch (_) {}
  try {
    new Notification(title, { body, icon: 'icon-192.png' });
  } catch (_) {}
}
