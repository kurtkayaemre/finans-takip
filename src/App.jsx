import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell, Sun, Moon, Settings, LayoutDashboard, CreditCard, Landmark, Receipt, Calculator,
  Download, Upload, X, Share, AlertTriangle, Clock, Gauge, CheckCircle2, RotateCcw, BellRing,
} from 'lucide-react';
import { useStore } from './store.js';
import { alertCount, buildAlerts, dayLabel, fmt, fmtPct, sendNotification, todayStr, usage } from './lib.js';
import { Badge, Modal, Switch, Field } from './ui.jsx';
import Dashboard from './views/Dashboard.jsx';
import Cards from './views/Cards.jsx';
import Loans from './views/Loans.jsx';
import Expenses from './views/Expenses.jsx';
import Simulator from './views/Simulator.jsx';

const TABS = [
  { id: 'ozet', label: 'Özet', icon: LayoutDashboard },
  { id: 'kartlar', label: 'Kartlar', icon: CreditCard },
  { id: 'krediler', label: 'Krediler', icon: Landmark },
  { id: 'giderler', label: 'Giderler', icon: Receipt },
  { id: 'simulator', label: 'Simülatör', icon: Calculator },
];
const NOTIF_KEY = 'finans-last-notif';
const A2HS_KEY = 'finans-a2hs-dismissed';

export default function App() {
  const store = useStore();
  const { state } = store;
  const [tab, setTab] = useState(() => localStorage.getItem('finans-tab') || 'ozet');
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [showAlerts, setShowAlerts] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => localStorage.setItem('finans-tab', tab), [tab]);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('finans-theme', dark ? 'dark' : 'light');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f172a' : '#4f46e5');
  }, [dark]);

  const alerts = useMemo(() => buildAlerts(state), [state]);
  const count = alertCount(alerts);

  // Günde en fazla 1 kez tarayıcı bildirimi
  useEffect(() => {
    if (!state.settings.notif || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    if (count === 0 || localStorage.getItem(NOTIF_KEY) === todayStr()) return;
    localStorage.setItem(NOTIF_KEY, todayStr());
    sendNotification('Finans Takip', summaryText(alerts));
  }, [count, state.settings.notif]); // eslint-disable-line

  const goTab = (id) => {
    setTab(id);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-dvh">
      <header
        className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur dark:border-slate-800 dark:bg-slate-950/85"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
          <div className="flex items-center gap-2 font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">₺</span>
            <span>Finans Takip</span>
          </div>
          <nav className="ml-6 hidden gap-1 md:flex">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => goTab(t.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${tab === t.id ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
              >
                <t.icon size={16} /> {t.label}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <IconBtn label="Uyarılar" onClick={() => setShowAlerts(true)}>
              <Bell size={20} />
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {count}
                </span>
              )}
            </IconBtn>
            <IconBtn label="Tema" onClick={() => setDark((d) => !d)}>{dark ? <Sun size={20} /> : <Moon size={20} />}</IconBtn>
            <IconBtn label="Ayarlar" onClick={() => setShowSettings(true)}><Settings size={20} /></IconBtn>
          </div>
        </div>
      </header>

      <IosBanner />

      <main
        className="mx-auto max-w-5xl px-4 pt-5 md:pb-10"
        style={{ paddingBottom: 'calc(6rem + env(safe-area-inset-bottom))' }}
      >
        {tab === 'ozet' && <Dashboard store={store} />}
        {tab === 'kartlar' && <Cards store={store} />}
        {tab === 'krediler' && <Loans store={store} />}
        {tab === 'giderler' && <Expenses store={store} />}
        {tab === 'simulator' && <Simulator store={store} />}
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90 md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-5">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => goTab(t.id)}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${tab === t.id ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500'}`}
            >
              <t.icon size={22} strokeWidth={tab === t.id ? 2.4 : 1.8} />
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      {showAlerts && <AlertsPanel store={store} alerts={alerts} onClose={() => setShowAlerts(false)} />}
      {showSettings && <SettingsModal store={store} dark={dark} setDark={setDark} onClose={() => setShowSettings(false)} />}
    </div>
  );
}

function summaryText(a) {
  const p = [];
  if (a.overdue.length) p.push(`${a.overdue.length} gecikmiş ödeme`);
  if (a.urgent.length) p.push(`${a.urgent.length} yaklaşan ödeme`);
  if (a.highUsage.length) p.push(`${a.highUsage.length} kartta yüksek limit kullanımı`);
  return p.join(', ') + '.';
}

function IconBtn({ children, label, onClick }) {
  return (
    <button onClick={onClick} aria-label={label} className="relative rounded-full p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
      {children}
    </button>
  );
}

function IosBanner() {
  const [show, setShow] = useState(() => {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    return ios && !standalone && !localStorage.getItem(A2HS_KEY);
  });
  if (!show) return null;
  return (
    <div className="bg-indigo-600 text-white">
      <div className="mx-auto flex max-w-5xl items-start gap-3 px-4 py-2.5 text-sm">
        <Share size={18} className="mt-0.5 shrink-0" />
        <p className="flex-1">Uygulama olarak kullanmak için <b>Paylaş &gt; Ana Ekrana Ekle</b> seçeneğine dokunun.</p>
        <button
          aria-label="Kapat"
          onClick={() => {
            localStorage.setItem(A2HS_KEY, '1');
            setShow(false);
          }}
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}

function AlertsPanel({ store, alerts, onClose }) {
  const { payCard, payLoan, toggleExpense } = store;
  const mark = (i) => (i.type === 'card' ? payCard(i.id, i.amount) : i.type === 'loan' ? payLoan(i.id) : toggleExpense(i.id));
  const empty = alertCount(alerts) === 0;

  const Row = ({ i, tone }) => (
    <div className={`flex items-center gap-3 rounded-xl p-3 ${tone === 'rose' ? 'bg-rose-50 dark:bg-rose-950/40' : 'bg-amber-50 dark:bg-amber-950/30'}`}>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{i.title}</p>
        <p className={`text-xs ${tone === 'rose' ? 'text-rose-600' : 'text-amber-700 dark:text-amber-300'}`}>
          {dayLabel(i.days)} · {fmt(i.amount)}
        </p>
      </div>
      <button className="btn btn-success btn-sm" onClick={() => mark(i)}><CheckCircle2 size={14} /> Ödendi</button>
    </div>
  );

  return (
    <Modal title="Uyarı Merkezi" onClose={onClose}>
      {empty ? (
        <p className="py-8 text-center text-sm text-slate-500">Şu an aktif uyarı yok. Her şey yolunda 👍</p>
      ) : (
        <div className="space-y-5">
          {alerts.overdue.length > 0 && (
            <Group icon={AlertTriangle} title="Gecikmiş Ödemeler" cls="text-rose-600">
              {alerts.overdue.map((i) => <Row key={i.key} i={i} tone="rose" />)}
            </Group>
          )}
          {alerts.urgent.length > 0 && (
            <Group icon={Clock} title="Yaklaşan Ödemeler" cls="text-amber-600">
              {alerts.urgent.map((i) => <Row key={i.key} i={i} tone="amber" />)}
            </Group>
          )}
          {alerts.highUsage.length > 0 && (
            <Group icon={Gauge} title="Yüksek Limit Kullanımı" cls="text-rose-600">
              {alerts.highUsage.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <span className="text-sm font-medium">{c.name}</span>
                  <Badge tone="rose">{fmtPct(usage(c), 0)} kullanım</Badge>
                </div>
              ))}
            </Group>
          )}
        </div>
      )}
    </Modal>
  );
}

function Group({ icon: Icon, title, cls, children }) {
  return (
    <div>
      <h3 className={`mb-2 flex items-center gap-1.5 text-sm font-semibold ${cls}`}><Icon size={16} /> {title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function SettingsModal({ store, dark, setDark, onClose }) {
  const { state, setSettings, replace, reset } = store;
  const fileRef = useRef(null);
  const [msg, setMsg] = useState('');
  const supported = typeof Notification !== 'undefined';
  const denied = supported && Notification.permission === 'denied';

  const toggleNotif = async (on) => {
    if (!on) return setSettings({ notif: false });
    if (!supported) return setMsg('Bu tarayıcı bildirimleri desteklemiyor. iPhone’da önce uygulamayı Ana Ekrana ekleyin (iOS 16.4+).');
    const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (p === 'granted') {
      setSettings({ notif: true });
      setMsg('');
    } else setMsg('Bildirim izni verilmedi. Tarayıcı/iOS ayarlarından izin verebilirsiniz.');
  };

  const test = () => {
    if (!supported || Notification.permission !== 'granted') return setMsg('Önce bildirimlere izin verin.');
    sendNotification('Test Bildirimi', 'Bildirimler çalışıyor ✅');
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ app: 'finans-takip', version: 1, data: state }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `finans-yedek-${todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const importData = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const j = JSON.parse(r.result);
        const d = j.data || j;
        if (!Array.isArray(d.cards) && !Array.isArray(d.loans) && !Array.isArray(d.expenses)) throw new Error();
        if (!window.confirm('Mevcut veriler yedekteki verilerle değiştirilecek. Devam edilsin mi?')) return;
        replace(d);
        setMsg('Yedek başarıyla yüklendi ✅');
      } catch {
        setMsg('Geçersiz yedek dosyası.');
      }
    };
    r.readAsText(file);
    e.target.value = '';
  };

  return (
    <Modal title="Ayarlar" onClose={onClose}>
      <div className="space-y-5">
        <Row title="Koyu tema" sub="Göz yormayan karanlık görünüm">
          <Switch checked={dark} onChange={setDark} label="Koyu tema" />
        </Row>

        <div className="space-y-3">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold"><BellRing size={16} /> Bildirimler</h3>
          <Row title="Tarayıcı Bildirimlerine İzin Ver" sub="Günde en fazla 1 kez hatırlatır">
            <Switch checked={state.settings.notif && !denied} onChange={toggleNotif} label="Bildirim izni" />
          </Row>
          <Field label="Uyarı Eşiği">
            <select className="input" value={state.settings.threshold} onChange={(e) => setSettings({ threshold: Number(e.target.value) })}>
              {[1, 3, 5, 7].map((d) => <option key={d} value={d}>{d} gün kala</option>)}
            </select>
          </Field>
          <button className="btn btn-soft w-full" onClick={test}><Bell size={16} /> Test Bildirimi Gönder</button>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Yedekleme</h3>
          <p className="text-xs text-slate-500">Yedeği indirip iPhone’unuza aktararak (AirDrop / Dosyalar) verilerinizi taşıyabilirsiniz.</p>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn btn-primary" onClick={exportData}><Download size={16} /> Yedekle (JSON İndir)</button>
            <button className="btn btn-soft" onClick={() => fileRef.current?.click()}><Upload size={16} /> Yedekten Geri Yükle</button>
          </div>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={importData} />
          <button
            className="btn btn-danger w-full"
            onClick={() => window.confirm('Tüm veriler silinip örnek verilere dönülsün mü?') && (reset(), setMsg('Örnek veriler yüklendi.'))}
          >
            <RotateCcw size={16} /> Örnek Verilere Sıfırla
          </button>
        </div>
        {msg && <p className="rounded-xl bg-indigo-50 p-3 text-sm text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">{msg}</p>}
      </div>
    </Modal>
  );
}

function Row({ title, sub, children }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-sm font-medium">{title}</p>
        {sub && <p className="text-xs text-slate-500">{sub}</p>}
      </div>
      {children}
    </div>
  );
}
