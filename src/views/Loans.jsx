import { useState } from 'react';
import { Landmark, Plus, Pencil, Trash2, CheckCircle2 } from 'lucide-react';
import { Badge, Empty, Field, Modal, NumInput, PageHeader, Progress, confirmDelete } from '../ui.jsx';
import { clampDay, dayLabel, dueInfo, fmt, fmtPct, num, uid } from '../lib.js';

const blank = { name: '', principal: '', remaining: '', installment: '', rate: '', totalInst: '', remainingInst: '', payDay: '10' };

export default function Loans({ store }) {
  const { state, upsert, remove, payLoan } = store;
  const [form, setForm] = useState(null);
  const f = (k) => (v) => setForm((s) => ({ ...s, [k]: v }));

  const openEdit = (l) =>
    setForm({
      id: l.id, name: l.name, principal: String(l.principal), remaining: String(l.remaining),
      installment: String(l.installment), rate: String(l.rate), totalInst: String(l.totalInst),
      remainingInst: String(l.remainingInst), payDay: String(l.payDay), paidMonth: l.paidMonth,
    });

  const save = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const totalInst = Math.max(1, Math.round(num(form.totalInst)));
    upsert('loans', {
      id: form.id || uid(),
      name: form.name.trim(),
      principal: num(form.principal),
      remaining: num(form.remaining),
      installment: num(form.installment),
      rate: num(form.rate),
      totalInst,
      remainingInst: Math.min(totalInst, Math.max(0, Math.round(num(form.remainingInst)))),
      payDay: clampDay(form.payDay),
      paidMonth: form.paidMonth || null,
    });
    setForm(null);
  };

  return (
    <div>
      <PageHeader
        title="Krediler"
        subtitle={`${state.loans.length} kredi`}
        action={<button className="btn btn-primary" onClick={() => setForm({ ...blank })}><Plus size={16} /> Kredi Ekle</button>}
      />
      {state.loans.length === 0 && <Empty icon={Landmark} title="Aktif kredi yok" text="Kredi ekleyerek taksitlerinizi takip edin." />}
      <div className="grid gap-4 md:grid-cols-2">
        {state.loans.map((l) => {
          const done = l.totalInst - l.remainingInst;
          const p = l.totalInst > 0 ? (done / l.totalInst) * 100 : 0;
          const due = dueInfo(l.payDay, l.paidMonth);
          const finished = l.remainingInst <= 0;
          return (
            <div key={l.id} className="card space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{l.name}</h3>
                  <p className="text-xs text-slate-500">Aylık faiz {fmtPct(l.rate, 2)} · Çekilen {fmt(l.principal)}</p>
                </div>
                <div className="flex gap-1">
                  <button className="btn btn-soft btn-sm" onClick={() => openEdit(l)} aria-label="Düzenle"><Pencil size={14} /></button>
                  <button className="btn btn-danger btn-sm" onClick={() => confirmDelete(l.name) && remove('loans', l.id)} aria-label="Sil"><Trash2 size={14} /></button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/60"><p className="text-[11px] text-slate-500">Kalan Borç</p><p className="font-semibold">{fmt(l.remaining)}</p></div>
                <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/60"><p className="text-[11px] text-slate-500">Aylık Taksit</p><p className="font-semibold">{fmt(l.installment)}</p></div>
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-500">{done}/{l.totalInst} taksit ödendi · {l.remainingInst} kaldı</span>
                  <span className="font-semibold">{fmtPct(p, 0)}</span>
                </div>
                <Progress value={p} tone="indigo" />
              </div>
              {finished ? (
                <Badge tone="emerald">Kredi tamamlandı 🎉</Badge>
              ) : (
                <Badge tone={due.overdue ? 'rose' : due.days <= 3 && !due.paid ? 'amber' : 'slate'}>
                  Ödeme günü: ayın {l.payDay}. günü · {due.paid ? `Bu ay ödendi · sonraki ${due.days} gün sonra` : dayLabel(due.days)}
                </Badge>
              )}
              <button className="btn btn-success w-full" disabled={finished || due.paid} onClick={() => payLoan(l.id)}>
                <CheckCircle2 size={16} /> {due.paid ? 'Bu Ayki Taksit Ödendi' : 'Bu Ayki Taksiti Öde'}
              </button>
            </div>
          );
        })}
      </div>

      {form && (
        <Modal title={form.id ? 'Krediyi Düzenle' : 'Yeni Kredi'} onClose={() => setForm(null)}>
          <form onSubmit={save} className="space-y-3">
            <Field label="Kredi Adı / Banka"><input className="input" required value={form.name} onChange={(e) => f('name')(e.target.value)} placeholder="Örn. İhtiyaç Kredisi" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Toplam Çekilen (₺)"><NumInput required value={form.principal} onChange={f('principal')} /></Field>
              <Field label="Kalan Toplam Borç (₺)"><NumInput required value={form.remaining} onChange={f('remaining')} /></Field>
              <Field label="Aylık Taksit (₺)"><NumInput required value={form.installment} onChange={f('installment')} /></Field>
              <Field label="Aylık Faiz (%)"><NumInput required value={form.rate} onChange={f('rate')} /></Field>
              <Field label="Toplam Taksit"><NumInput required min="1" value={form.totalInst} onChange={f('totalInst')} /></Field>
              <Field label="Kalan Taksit"><NumInput required value={form.remainingInst} onChange={f('remainingInst')} /></Field>
            </div>
            <Field label="Her Ayın Ödeme Günü"><NumInput min="1" max="31" value={form.payDay} onChange={f('payDay')} /></Field>
            <button className="btn btn-primary w-full">Kaydet</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
