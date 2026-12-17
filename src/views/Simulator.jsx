import { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend, ResponsiveContainer } from 'recharts';
import { Snowflake, Mountain, Sparkles, PartyPopper, Route } from 'lucide-react';
import { Badge, Empty, Field, NumInput, PageHeader } from '../ui.jsx';
import { addMonthsLabel, buildDebts, fmt, num, simulate, totals } from '../lib.js';

export default function Simulator({ store }) {
  const { state } = store;
  const t = totals(state);
  const [extra, setExtra] = useState('');
  const [pick, setPick] = useState('aval');
  const debts = useMemo(() => buildDebts(state), [state]);
  const ex = Math.max(0, num(extra));

  const { snow, aval } = useMemo(
    () => ({ snow: simulate(debts, ex, 'snow'), aval: simulate(debts, ex, 'aval') }),
    [debts, ex]
  );

  if (debts.length === 0)
    return (
      <div>
        <PageHeader title="Borç Kapatma Simülatörü" />
        <Empty icon={PartyPopper} title="Kapatılacak borç yok" text="Kart veya kredi borcu eklediğinizde simülasyon burada görünür." />
      </div>
    );

  const best = Math.abs(snow.interest - aval.interest) < 0.5 ? (snow.months <= aval.months ? 'snow' : 'aval') : snow.interest < aval.interest ? 'snow' : 'aval';
  const diff = Math.abs(snow.interest - aval.interest);
  const res = { snow, aval };

  const len = Math.max(snow.series.length, aval.series.length);
  const chart = Array.from({ length: len }, (_, i) => ({
    ay: i,
    Kartopu: Math.round(snow.series[i]?.total ?? 0),
    Çığ: Math.round(aval.series[i]?.total ?? 0),
  }));
  const step = Math.max(1, Math.floor(len / 60));
  const chartData = chart.filter((_, i) => i % step === 0 || i === len - 1);

  const cards = [
    { id: 'snow', name: 'Kartopu', desc: 'Ekstra bütçe en düşük bakiyeli borca', icon: Snowflake, r: snow },
    { id: 'aval', name: 'Çığ', desc: 'Ekstra bütçe en yüksek faizli borca', icon: Mountain, r: aval },
  ];
  const sel = res[pick];

  return (
    <div className="space-y-5">
      <PageHeader title="Borç Kapatma Simülatörü" subtitle="Kartopu ve Çığ yöntemlerini karşılaştırın" />
      <div className="card space-y-3">
        <Field label="Aylık Ekstra Ödeme Tutarı (₺)" hint="Asgari/taksit ödemelerinin üzerine her ay ayırabileceğiniz tutar.">
          <NumInput value={extra} onChange={setExtra} placeholder="0" />
        </Field>
        <button
          className="btn btn-soft w-full sm:w-auto"
          disabled={t.free <= 0}
          onClick={() => setExtra(String(Math.floor(t.free)))}
        >
          <Sparkles size={16} /> Kalan Bütçeyi Kullan ({fmt(Math.max(0, t.free))})
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {cards.map((c) => (
          <div key={c.id} className={`card space-y-3 ${best === c.id ? 'ring-2 ring-emerald-500' : ''}`}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300"><c.icon size={18} /></div>
                <div>
                  <h3 className="font-semibold">{c.name}</h3>
                  <p className="text-xs text-slate-500">{c.desc}</p>
                </div>
              </div>
              {best === c.id && <Badge tone="emerald">Önerilen</Badge>}
            </div>
            {!c.r.finished ? (
              <p className="text-sm text-rose-600">50 yıl içinde kapanmıyor — ödemeler faizi karşılamıyor. Ekstra ödeme ekleyin.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <p className="text-xs text-slate-500">Borçsuz olma süresi</p>
                  <p className="text-xl font-bold">{c.r.months} ay</p>
                  <p className="text-[11px] text-slate-400">{addMonthsLabel(c.r.months)}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <p className="text-xs text-slate-500">Toplam faiz maliyeti</p>
                  <p className="text-xl font-bold">{fmt(c.r.interest)}</p>
                </div>
              </div>
            )}
            {best === c.id && diff >= 0.5 && (
              <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                Diğer yönteme göre {fmt(diff)} faiz tasarrufu
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="card">
        <h3 className="mb-3 font-semibold">Borç Erime Grafiği</h3>
        <div className="h-64 sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b855" />
              <XAxis dataKey="ay" tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={(v) => `${v}.ay`} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} width={48} tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}B` : v)} />
              <Tooltip formatter={(v) => fmt(v)} labelFormatter={(l) => `${l}. ay`} contentStyle={{ borderRadius: 12 }} />
              <Legend />
              <Line type="monotone" dataKey="Kartopu" stroke="#0ea5e9" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="Çığ" stroke="#f43f5e" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 font-semibold"><Route size={16} /> Yol Haritası</h3>
          <div className="flex rounded-xl bg-slate-100 p-1 text-xs dark:bg-slate-800">
            {[['snow', 'Kartopu'], ['aval', 'Çığ']].map(([id, n]) => (
              <button key={id} onClick={() => setPick(id)} className={`rounded-lg px-3 py-1.5 font-medium ${pick === id ? 'bg-white shadow dark:bg-slate-700' : 'text-slate-500'}`}>{n}</button>
            ))}
          </div>
        </div>
        <ol className="relative ml-3 space-y-4 border-l-2 border-indigo-200 pl-5 dark:border-indigo-500/30">
          {sel.roadmap.map((d) => (
            <li key={d.id} className="relative">
              <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-indigo-500 ring-4 ring-white dark:ring-slate-900" />
              <p className="font-medium">{d.name} <Badge tone={d.kind === 'Kart' ? 'violet' : 'sky'}>{d.kind}</Badge></p>
              <p className="text-sm text-slate-500">{d.closed}. ayda kapanır · {addMonthsLabel(d.closed)}</p>
            </li>
          ))}
          {!sel.finished && <li className="text-sm text-rose-600">Kalan borçlar 50 yıl içinde kapanmıyor.</li>}
        </ol>
      </div>
    </div>
  );
}
