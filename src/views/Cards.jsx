import { useState } from 'react';
import { CreditCard, Plus, Pencil, Trash2, CheckCircle2, RefreshCw } from 'lucide-react';
import { AmountModal, Badge, Empty, Field, Modal, NumInput, PageHeader, Progress, Switch, confirmDelete } from '../ui.jsx';
import { cardMin, clampDay, dayLabel, dueInfo, fmt, fmtPct, minAuto, num, uid, usage, usageTone } from '../lib.js';

const blank = { name: '', limit: '', debt: '', rate: '4.25', cutDay: '1', dueDay: '10', minAuto: true, minPayment: '' };

export default function Cards({ store }) {
  const { state, upsert, remove, payCard, setCardDebt } = store;
  const [form, setForm] = useState(null);
  const [amt, setAmt] = useState(null);

  const openEdit = (c) =>
    setForm({
      id: c.id, name: c.name, limit: String(c.limit), debt: String(c.debt), rate: String(c.rate),
      cutDay: String(c.cutDay), dueDay: String(c.dueDay), minAuto: c.minAuto !== false,
      minPayment: String(c.minPayment || ''), paidMonth: c.paidMonth,
    });

  const save = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    upsert('cards', {
      id: form.id || uid(),
      name: form.name.trim(),
      limit: num(form.limit),
      debt: num(form.debt),
      rate: form.rate === '' ? 4.25 : num(form.rate),
      cutDay: clampDay(form.cutDay),
      dueDay: clampDay(form.dueDay),
      minAuto: form.minAuto,
      minPayment: num(form.minPayment),
      paidMonth: form.paidMonth || null,
    });
    setForm(null);
  };
  const f = (k) => (v) => setForm((s) => ({ ...s, [k]: v }));
  const preview = form ? { limit: num(form.limit), debt: num(form.debt) } : null;

  return (
    <div>
      <PageHeader
        title="Kredi Kartları"
        subtitle={`${state.cards.length} kart`}
        action={
          <button className="btn btn-primary" onClick={() => setForm({ ...blank })}>
            <Plus size={16} /> Kart Ekle
          </button>
        }
      />
      {state.cards.length === 0 && (
        <Empty icon={CreditCard} title="Henüz kart yok" text="İlk kredi kartınızı ekleyerek başlayın." />
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {state.cards.map((c) => {
          const u = usage(c);
          const due = dueInfo(c.dueDay, c.paidMonth);
          return (
            <div key={c.id} className="card space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{c.name}</h3>
                  <p className="text-xs text-slate-500">
                    Faiz {fmtPct(c.rate, 2)} · Kesim: her ayın {c.cutDay}. günü
                  </p>
                </div>
                <div className="flex gap-1">
                  <button className="btn btn-soft btn-sm" onClick={() => openEdit(c)} aria-label="Düzenle"><Pencil size={14} /></button>
                  <button className="btn btn-danger btn-sm" onClick={() => confirmDelete(c.name) && remove('cards', c.id)} aria-label="Sil"><Trash2 size={14} /></button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-sm">
                <Stat label="Limit" v={fmt(c.limit)} />
                <Stat label="Borç" v={fmt(c.debt)} />
                <Stat label="Kalan Limit" v={fmt(Math.max(0, c.limit - c.debt))} />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-500">Limit kullanımı</span>
                  <span className="font-semibold">{fmtPct(u, 0)}</span>
                </div>
                <Progress value={u} tone={usageTone(u)} />
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Badge tone={due.overdue ? 'rose' : due.days <= 3 && !due.paid ? 'amber' : 'slate'}>
                  Son ödeme: ayın {c.dueDay}. günü · {due.paid ? 'Bu ay ödendi' : dayLabel(due.days)}
                </Badge>
              </div>
              <p className="text-sm text-slate-500">
                Asgari ödeme: <b className="text-slate-900 dark:text-slate-100">{fmt(cardMin(c))}</b>
                {c.minAuto === false ? ' (manuel)' : ' (tahmini)'}
              </p>
              <div className="flex gap-2">
                <button className="btn btn-success flex-1" disabled={c.debt <= 0} onClick={() => setAmt({ c, mode: 'pay' })}>
                  <CheckCircle2 size={16} /> Ödeme Yapıldı
                </button>
                <button className="btn btn-soft flex-1" onClick={() => setAmt({ c, mode: 'debt' })}>
                  <RefreshCw size={16} /> Borç Güncelle
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {form && (
        <Modal title={form.id ? 'Kartı Düzenle' : 'Yeni Kart'} onClose={() => setForm(null)}>
          <form onSubmit={save} className="space-y-3">
            <Field label="Kart Adı / Banka"><input className="input" required value={form.name} onChange={(e) => f('name')(e.target.value)} placeholder="Örn. Garanti Bonus" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Toplam Limit (₺)"><NumInput required value={form.limit} onChange={f('limit')} /></Field>
              <Field label="Güncel Borç (₺)"><NumInput required value={form.debt} onChange={f('debt')} /></Field>
            </div>
            <p className="rounded-xl bg-slate-100 px-3 py-2 text-sm dark:bg-slate-800">
              Kalan limit: <b>{fmt(Math.max(0, preview.limit - preview.debt))}</b>
            </p>
            <Field label="Aylık Akdi Faiz Oranı (%)"><NumInput value={form.rate} onChange={f('rate')} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Hesap Kesim Günü"><NumInput min="1" max="31" value={form.cutDay} onChange={f('cutDay')} /></Field>
              <Field label="Son Ödeme Günü"><NumInput min="1" max="31" value={form.dueDay} onChange={f('dueDay')} /></Field>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <div className="text-sm">
                <p className="font-medium">Asgari ödemeyi otomatik hesapla</p>
                <p className="text-xs text-slate-500">≈ {fmt(minAuto({ limit: num(form.limit), debt: num(form.debt) }))} (limit ≤ 50.000 ₺: %20, üstü: %40)</p>
              </div>
              <Switch checked={form.minAuto} onChange={f('minAuto')} label="Otomatik asgari" />
            </div>
            {!form.minAuto && <Field label="Asgari Ödeme Tutarı (₺)"><NumInput value={form.minPayment} onChange={f('minPayment')} /></Field>}
            <button className="btn btn-primary w-full">Kaydet</button>
          </form>
        </Modal>
      )}

      {amt && amt.mode === 'pay' && (
        <AmountModal
          title={`${amt.c.name} · Ödeme`} label="Ödenen tutar (₺)" initial={Math.min(cardMin(amt.c), amt.c.debt)} cta="Ödemeyi Kaydet"
          onSubmit={(v) => payCard(amt.c.id, v)} onClose={() => setAmt(null)}
        />
      )}
      {amt && amt.mode === 'debt' && (
        <AmountModal
          title={`${amt.c.name} · Borç Güncelle`} label="Güncel borç (₺)" initial={amt.c.debt} cta="Güncelle"
          onSubmit={(v) => setCardDebt(amt.c.id, v)} onClose={() => setAmt(null)}
        />
      )}
    </div>
  );
}

function Stat({ label, v }) {
  return (
    <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/60">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="truncate text-[13px] font-semibold">{v}</p>
    </div>
  );
}
