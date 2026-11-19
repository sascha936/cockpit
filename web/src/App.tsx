import { useEffect, useState } from 'react';
import { urgentItems } from '../../shared/src/index';
import { ToastProvider } from './components/ui';
import { useActionItems, useNow } from './lib/derived';
import { showLocalNotification } from './lib/notify';
import { getState, updateLocal, useAppState } from './lib/store';
import { TerminePage } from './pages/Termine';
import { AufgabenPage } from './pages/Aufgaben';
import { AktienPage } from './pages/Aktien';
import { EinstellungenPage } from './pages/Einstellungen';

export type Tab = 'termine' | 'aufgaben' | 'aktien' | 'einstellungen';

const TABS: { id: Tab; label: string; ico: string }[] = [
  { id: 'termine', label: 'Termine', ico: '📅' },
  { id: 'aufgaben', label: 'Zu erledigen', ico: '⚠️' },
  { id: 'aktien', label: 'Aktien & News', ico: '📈' },
  { id: 'einstellungen', label: 'Einstellungen', ico: '⚙️' },
];

function initialTab(): Tab {
  const h = location.hash.replace('#', '') as Tab;
  if (TABS.some((t) => t.id === h)) return h;
  try {
    const s = localStorage.getItem('cockpit.tab') as Tab | null;
    if (s && TABS.some((t) => t.id === s)) return s;
  } catch {
    /* egal */
  }
  return 'termine';
}

export function App() {
  const s = useAppState();
  const [tab, setTab] = useState<Tab>(initialTab);
  const now = useNow();
  const { items } = useActionItems(now);
  const urgent = urgentItems(items, now);

  // Hell/Dunkel
  useEffect(() => {
    document.documentElement.dataset.theme = s.config.general.theme;
  }, [s.config.general.theme]);

  useEffect(() => {
    try {
      localStorage.setItem('cockpit.tab', tab);
    } catch {
      /* egal */
    }
    history.replaceState(null, '', `#${tab}`);
    window.scrollTo(0, 0);
  }, [tab]);

  // Hinweis beim Öffnen (max. 1x pro Tag), nur wenn erlaubt
  useEffect(() => {
    const st = getState();
    const day = now.toDateString();
    if (!st.local.notifyOnOpen || !urgent.length || st.local.lastNotifyDay === day) return;
    showLocalNotification(`⚠️ ${urgent.length} Aufgabe(n) mit Frist`, urgent.slice(0, 3).map((i) => i.title).join(' · ')).then((ok) => {
      if (ok) updateLocal((l) => ({ ...l, lastNotifyDay: day }));
    });
  }, [urgent.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <ToastProvider>
      <main>
        {tab === 'termine' && <TerminePage go={setTab} />}
        {tab === 'aufgaben' && <AufgabenPage go={setTab} />}
        {tab === 'aktien' && <AktienPage go={setTab} />}
        {tab === 'einstellungen' && <EinstellungenPage />}
      </main>
      <nav className="tabbar" aria-label="Hauptnavigation">
        {TABS.map((t) => (
          <button key={t.id} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
            <span className="ico" aria-hidden>
              {t.ico}
            </span>
            {t.label}
            {t.id === 'aufgaben' && urgent.length > 0 && <span className="badge" aria-label={`${urgent.length} dringend`}>{urgent.length}</span>}
          </button>
        ))}
      </nav>
    </ToastProvider>
  );
}
