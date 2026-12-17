import { useState } from 'react';
import { Receipt, Plus, Pencil, Trash2, CheckCircle2, Undo2 } from 'lucide-react';
import { Badge, Empty, Field, Modal, NumInput, PageHeader, confirmDelete } from '../ui.jsx';
import { CATEGORIES, CATEGORY_TONE, clampDay, dayLabel, dueInfo, fmt, num, uid } from '../lib.js';

const blank = { name: '', category: CATEGORIES[0], amount: '', day: '1' };

export default function Expenses({ store }) {
  const { state, upsert, remove, toggleExpense } = store;
  const [form, setForm] = useState(null);
  const f = (k) => (v) => setForm((s) => ({ ...s, [k]: v }));
  const total = state.expenses.reduce((a, e) => a + e.amount, 0);

  const save = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    upsert('expenses', {
      id: form.id || uid(),
      name: form.name.trim(),
      category: form.category,
      amount: num(form.amount),
      day: clampDay(form.day),
      paidMonth: form.paidMonth || null,
    });
    setForm(null);
  };

  return (
    <div>
      <PageHeader
        title="Sabit Giderler"
        subtitle={`Aylık toplam ${fmt(total)}`}
        action={<button className="btn btn-primary" onClick={() => setForm({ ...blank })}><Plus size={16} /> Gider Ekle</button>}
      />
      {state.expenses.length === 0 && <Empty icon={Receipt} title="Sabit gider yok" text="Kira, fatura ve aboneliklerinizi ekleyin." />}
      <div className="grid gap-3 md:grid-cols-2">
        {state.expenses.map((x) => {
          const due = dueInfo(x.day, x.paidMonth);
          return (
            <div key={x.id} className="card space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{x.name}</h3>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <Badge tone={CATEGORY_TONE[x.category]}>{x.category}</Badge>
                    <Badge tone={due.overdue ? 'rose' : due.days <= 3 && !due.paid ? 'amber' : 'slate'}>
                      Ayın {x.day}. günü · {due.paid ? 'Bu ay ödendi' : dayLabel(due.days)}
                    </Badge>
                  </div>
                </div>
                <p className="whitespace-nowrap text-lg font-bold">{fmt(x.amount)}</p>
              </div>
              <div className="flex gap-2">
                <button className={`btn flex-1 ${due.paid ? 'btn-soft' : 'btn-success'}`} onClick={() => toggleExpense(x.id)}>
                  {due.paid ? <><Undo2 size={16} /> Geri Al</> : <><CheckCircle2 size={16} /> Bu Ay Ödendi</>}
                </button>
                <button className="btn btn-soft" onClick={() => setForm({ id: x.id, name: x.name, category: x.category, amount: String(x.amount), day: String(x.day), paidMonth: x.paidMonth })} aria-label="Düzenle"><Pencil size={16} /></button>
                <button className="btn btn-danger" onClick={() => confirmDelete(x.name) && remove('expenses', x.id)} aria-label="Sil"><Trash2 size={16} /></button>
              </div>
            </div>
          );
        })}
      </div>

      {form && (
        <Modal title={form.id ? 'Gideri Düzenle' : 'Yeni Sabit Gider'} onClose={() => setForm(null)}>
          <form onSubmit={save} className="space-y-3">
            <Field label="Gider Adı"><input className="input" required value={form.name} onChange={(e) => f('name')(e.target.value)} placeholder="Örn. Elektrik" /></Field>
            <Field label="Kategori">
              <select className="input" value={form.category} onChange={(e) => f('category')(e.target.value)}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Aylık Tutar (₺)"><NumInput required value={form.amount} onChange={f('amount')} /></Field>
              <Field label="Ödeme Günü"><NumInput min="1" max="31" value={form.day} onChange={f('day')} /></Field>
            </div>
            <button className="btn btn-primary w-full">Kaydet</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
