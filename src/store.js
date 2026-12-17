import { useEffect, useState } from 'react';
import { monthKey, uid } from './lib.js';

const KEY = 'finans-takip-v1';

export const seed = () => ({
  income: 0,
  cardMode: 'min',
  settings: { notif: false, threshold: 3 },
  cards: [
    { id: uid(), name: 'Garanti Bonus', limit: 60000, debt: 32500, rate: 4.25, cutDay: 5, dueDay: 15, minAuto: true, minPayment: 0, paidMonth: null },
    { id: uid(), name: 'Yapı Kredi World', limit: 30000, debt: 26400, rate: 4.25, cutDay: 20, dueDay: 28, minAuto: true, minPayment: 0, paidMonth: null },
  ],
  loans: [
    { id: uid(), name: 'İhtiyaç Kredisi (Ziraat)', principal: 100000, remaining: 72000, installment: 6000, rate: 3.5, totalInst: 24, remainingInst: 12, payDay: 10, paidMonth: null },
  ],
  expenses: [
    { id: uid(), name: 'Kira', category: 'Kira/Barınma', amount: 15000, day: 1, paidMonth: null },
    { id: uid(), name: 'İnternet', category: 'Faturalar', amount: 450, day: 12, paidMonth: null },
    { id: uid(), name: 'Dijital Abonelik', category: 'Abonelikler', amount: 250, day: 18, paidMonth: null },
  ],
});

export function normalize(raw) {
  const base = seed();
  if (!raw || typeof raw !== 'object') return base;
  return {
    income: Number(raw.income) || 0,
    cardMode: raw.cardMode === 'full' ? 'full' : 'min',
    settings: { ...base.settings, ...(raw.settings || {}) },
    cards: Array.isArray(raw.cards) ? raw.cards : [],
    loans: Array.isArray(raw.loans) ? raw.loans : [],
    expenses: Array.isArray(raw.expenses) ? raw.expenses : [],
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch (_) {}
  return seed();
}

export function useStore() {
  const [state, setState] = useState(load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (_) {}
  }, [state]);

  const mk = monthKey;
  const mapCol = (col, id, fn) => setState((s) => ({ ...s, [col]: s[col].map((x) => (x.id === id ? fn(x) : x)) }));

  return {
    state,
    replace: (next) => setState(normalize(next)),
    reset: () => setState(seed()),
    set: (patch) => setState((s) => ({ ...s, ...patch })),
    setSettings: (patch) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
    upsert: (col, item) =>
      setState((s) => ({
        ...s,
        [col]: s[col].some((x) => x.id === item.id) ? s[col].map((x) => (x.id === item.id ? item : x)) : [...s[col], item],
      })),
    remove: (col, id) => setState((s) => ({ ...s, [col]: s[col].filter((x) => x.id !== id) })),
    payCard: (id, amount) =>
      mapCol('cards', id, (c) => ({ ...c, debt: Math.max(0, c.debt - amount), paidMonth: mk() })),
    setCardDebt: (id, debt) => mapCol('cards', id, (c) => ({ ...c, debt: Math.max(0, debt) })),
    payLoan: (id) =>
      mapCol('loans', id, (l) => {
        if (l.remainingInst <= 0) return l;
        const remainingInst = l.remainingInst - 1;
        return {
          ...l,
          remainingInst,
          remaining: remainingInst === 0 ? 0 : Math.max(0, l.remaining - l.installment),
          paidMonth: mk(),
        };
      }),
    toggleExpense: (id) =>
      mapCol('expenses', id, (e) => ({ ...e, paidMonth: e.paidMonth === mk() ? null : mk() })),
  };
}
