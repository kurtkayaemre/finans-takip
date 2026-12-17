import { Wallet, PiggyBank, Scale, CalendarClock, TrendingUp, Flame } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge, Field, NumInput, Switch } from '../ui.jsx';
import { buildItems, dayLabel, fmt, fmtDate, fmtPct, num, totals } from '../lib.js';

export default function Dashboard({ store, go, markPaid }) {
  const { state, set } = store;
  const t = totals(state);
  const items = buildItems(state);

  const summary = [
    { label: 'Toplam Kart Limiti', v: t.limit, icon: Wallet, c: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-500/10 dark:text-indigo-300' },
    { label: 'Kullanılabilir Limit', v: t.available, icon: PiggyBank, c: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-300' },
    { label: 'Toplam Güncel Borç', v: t.totalDebt, icon: Scale, c: 'text-rose-600 bg-rose-50 dark:bg-rose-500/10 dark:text-rose-300', sub: `Kart ${fmt(t.cardDebt)} · Kredi ${fmt(t.loanDebt)}` },
    { label: 'Bu Ay Ödenecek', v: t.outflow, icon: CalendarClock, c: 'text-amber-600 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-300', sub: 'Taksit + kart + sabit gider' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summary.map((s) => (
          <div key={s.label} className="card">
            <div className={`mb-2 inline-flex rounded-xl p-2 ${s.c}`}><s.icon size={18} /></div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{s.label}</p>
            <p className="text-base font-bold sm:text-lg">{fmt(s.v)}</p>
            {s.sub && <p className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">{s.sub}</p>}
          </div>
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Yaklaşan Ödemeler</h2>
        {items.length === 0 ? (
          <div className="card text-center text-sm text-slate-500">Bu ay için bekleyen ödeme yok 🎉</div>
        ) : (
          <div className="card divide-y divide-slate-100 p-0 dark:divide-slate-800">
            {items.map((i) => {
              const hot = i.overdue || i.days <= 3;
              return (
                <div
                  key={i.key}
                  className={`flex items-center gap-3 p-3.5 ${i.overdue ? 'bg-rose-50/70 dark:bg-rose-950/30' : hot ? 'bg-amber-50/70 dark:bg-amber-950/20' : ''}`}
                >
                  <div className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl text-xs font-bold ${i.overdue ? 'bg-rose-500 text-white' : hot ? 'bg-amber-400 text-amber-950' : 'bg-slate-100 dark:bg-slate-800'}`}>
                    <span className="text-base leading-none">{i.date.getDate()}</span>
                    <span className="text-[9px] font-medium uppercase">{i.date.toLocaleDateString('tr-TR', { month: 'short' })}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{i.title}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      <Badge tone={i.tone}>{i.label}</Badge>
                      <span className={`text-xs ${i.overdue ? 'font-semibold text-rose-600' : hot ? 'font-semibold text-amber-700 dark:text-amber-300' : 'text-slate-500'}`}>
                        {dayLabel(i.days)}
                      </span>
                    </div>
                  </div>
                  <p className="whitespace-nowrap text-sm font-semibold">{fmt(i.amount)}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Balance state={state} t={t} set={set} />
    </div>
  );
}

const COLORS = { loan: '#6366f1', card: '#a855f7', exp: '#f59e0b', free: '#10b981' };

function Balance({ state, t, set }) {
  const full = state.cardMode === 'full';
  const data = [
    { name: 'Kredi Taksitleri', value: t.loanMonthly, color: COLORS.loan },
    { name: 'Kart Ödemeleri', value: t.cardMonthly, color: COLORS.card },
    { name: 'Sabit Giderler', value: t.expMonthly, color: COLORS.exp },
    { name: 'Kalan Serbest Bütçe', value: Math.max(0, t.free), color: COLORS.free },
  ];
  const sliceTotal = data.reduce((a, d) => a + d.value, 0) || 1;
  const tone = t.ratio <= 30 ? 'emerald' : t.ratio <= 50 ? 'amber' : 'rose';
  const toneInfo = {
    emerald: ['Sağlıklı', 'text-emerald-600 dark:text-emerald-400'],
    amber: ['Dikkatli Olunmalı', 'text-amber-600 dark:text-amber-400'],
    rose: ['Yüksek Yük', 'text-rose-600 dark:text-rose-400'],
  }[tone];

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">Gelir ve Finansal Denge</h2>
      <div className="card space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Aylık Toplam Gelir (₺)">
            <NumInput value={state.income === 0 ? '' : state.income} placeholder="Örn. 55000" onChange={(v) => set({ income: num(v) })} />
          </Field>
          <div className="flex items-end">
            <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <span className="text-sm">{full ? 'Kartlarda tüm güncel borcu ödeme' : 'Kartlarda sadece asgari ödeme'}</span>
              <Switch checked={full} onChange={(v) => set({ cardMode: v ? 'full' : 'min' })} label="Kart ödeme modu" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Metric label="Toplam Aylık Çıkış" v={fmt(t.outflow)} />
          <Metric label="Gerçek Kalan Serbest Bütçe" v={fmt(t.free)} cls={t.free < 0 ? 'text-rose-600' : 'text-emerald-600'} />
          <Metric label="Toplam Yükümlülük Oranı" v={state.income > 0 ? fmtPct(t.ratio) : '—'} />
        </div>
      </div>

      {state.income <= 0 ? (
        <div className="card flex flex-col items-center gap-2 py-10 text-center">
          <div className="rounded-full bg-indigo-50 p-3 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300"><TrendingUp size={28} /></div>
          <p className="font-semibold">Grafikleri görmek için aylık gelirinizi girin</p>
          <p className="max-w-sm text-sm text-slate-500">Gelirinizi yukarıdaki alana yazdığınızda gelir dağılımınız ve borç yükünüz burada görünecek.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card">
            <h3 className="mb-2 font-semibold">Gelir Dağılımı</h3>
            <div className="relative h-60">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data} dataKey="value" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none">
                    {data.map((d) => <Cell key={d.name} fill={d.color} />)}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) =>
                      active && payload?.length ? (
                        <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800">
                          <p className="font-semibold">{payload[0].name}</p>
                          <p>{fmt(payload[0].value)} · {fmtPct((payload[0].value / sliceTotal) * 100)}</p>
                        </div>
                      ) : null
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xs text-slate-500">Gelir</span>
                <span className="text-sm font-bold">{fmt(state.income)}</span>
              </div>
            </div>
            <ul className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
              {data.map((d) => (
                <li key={d.name} className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                  <span className="truncate text-slate-600 dark:text-slate-300">{d.name}</span>
                </li>
              ))}
            </ul>
            {t.free < 0 && <p className="mt-2 text-xs text-rose-600">Giderleriniz gelirinizi {fmt(-t.free)} aşıyor.</p>}
          </div>

          <div className="card">
            <h3 className="mb-2 flex items-center gap-1.5 font-semibold"><Flame size={16} /> Borç / Yükümlülük Yükü</h3>
            <p className={`text-4xl font-bold ${toneInfo[1]}`}>{fmtPct(t.ratio)}</p>
            <p className={`mb-5 font-medium ${toneInfo[1]}`}>{toneInfo[0]}</p>
            <div className="relative pt-5">
              <div className="flex h-4 overflow-hidden rounded-full">
                <div className="bg-emerald-500" style={{ width: '30%' }} />
                <div className="bg-amber-400" style={{ width: '20%' }} />
                <div className="flex-1 bg-rose-500" />
              </div>
              <div
                className="absolute top-0 -translate-x-1/2 transition-all"
                style={{ left: `${Math.min(100, t.ratio)}%` }}
              >
                <div className="mx-auto h-0 w-0 border-x-[6px] border-t-[8px] border-x-transparent border-t-slate-700 dark:border-t-slate-200" />
              </div>
              <div className="mt-1 flex text-[11px] text-slate-500">
                <span style={{ width: '30%' }}>%0–30</span>
                <span style={{ width: '20%' }}>%31–50</span>
                <span>%50+</span>
              </div>
            </div>
            <p className="mt-4 text-xs text-slate-500">Toplam aylık çıkış / aylık gelir. {t.ratio > 100 && 'Gelir aşılıyor; çubuk %100’de gösterilir.'}</p>
          </div>
        </div>
      )}
    </section>
  );
}

function Metric({ label, v, cls = '' }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`text-lg font-bold ${cls}`}>{v}</p>
    </div>
  );
}
