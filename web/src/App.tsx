import { lazy, Suspense, useEffect, useState } from 'react';
import { CalendarDays, ChartLine, Languages, ListChecks, Settings } from 'lucide-react';
import { urgentItems } from '../../shared/src/index';
import { SnackbarProvider } from './components/ui';
import { useActionItems, useNow } from './lib/derived';
import { showLocalNotification } from './lib/notify';
import { getState, updateLocal, useAppState } from './lib/store';
import { TerminePage } from './pages/Termine';
import { AufgabenPage } from './pages/Aufgaben';
import { AktienPage } from './pages/Aktien';
import { EinstellungenPage } from './pages/Einstellungen';
// Lernbereich (mit allen Inhalten) erst bei Bedarf laden
const LernenPage = lazy(() => import('./lernen/LernenPage').then((m) => ({ default: m.LernenPage })));

export type Tab = 'termine' | 'aufgaben' | 'aktien' | 'lernen' | 'einstellungen';

const TABS: { id: Tab; label: string; Icon: typeof CalendarDays }[] = [
  { id: 'termine', label: 'Termine', Icon: CalendarDays },
  { id: 'aufgaben', label: 'Aufgaben', Icon: ListChecks },
  { id: 'aktien', label: 'Aktien', Icon: ChartLine },
  { id: 'lernen', label: 'Lernen', Icon: Languages },
  { id: 'einstellungen', label: 'Einstellungen', Icon: Settings },
];

function initialTab(): Tab {
  const h = location.hash.replace('#', '') as Tab;
  if (TABS.some((t) => t.id === h)) return h;
  try {
    const s = localStorage.getItem('cockpit.tab') as Tab | null;
    if (s && TABS.some((t) => t.id === s)) return s;
  } catch {
    /* ohne Speicher: Standard */
  }
  return 'termine';
}

export function App() {
  const s = useAppState();
  const [tab, setTab] = useState<Tab>(initialTab);
  const now = useNow();
  const { items } = useActionItems(now);
  const urgent = urgentItems(items, now);

  useEffect(() => {
    document.documentElement.dataset.theme = s.config.general.theme;
  }, [s.config.general.theme]);

  useEffect(() => {
    try {
      localStorage.setItem('cockpit.tab', tab);
    } catch {
      /* ohne Speicher */
    }
    history.replaceState(null, '', `#${tab}`);
    window.scrollTo(0, 0);
  }, [tab]);

  // Hinweis beim Öffnen (höchstens einmal pro Tag), nur wenn erlaubt
  useEffect(() => {
    const st = getState();
    const day = now.toDateString();
    if (!st.local.notifyOnOpen || !urgent.length || st.local.lastNotifyDay === day) return;
    const title = urgent.length === 1 ? '1 Aufgabe mit Frist' : `${urgent.length} Aufgaben mit Frist`;
    showLocalNotification(title, urgent.slice(0, 3).map((i) => i.title).join(', ')).then((ok) => {
      if (ok) updateLocal((l) => ({ ...l, lastNotifyDay: day }));
    });
  }, [urgent.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <SnackbarProvider>
      <main>
        {tab === 'termine' && <TerminePage go={setTab} />}
        {tab === 'aufgaben' && <AufgabenPage />}
        {tab === 'aktien' && <AktienPage go={setTab} />}
        {tab === 'lernen' && (
          <Suspense fallback={<p className="page-meta" style={{ paddingTop: 'var(--s8)' }}>Lädt …</p>}>
            <LernenPage />
          </Suspense>
        )}
        {tab === 'einstellungen' && <EinstellungenPage />}
      </main>
      <nav className="tabbar" aria-label="Hauptnavigation">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <Icon size={24} strokeWidth={tab === id ? 2 : 1.6} aria-hidden />
            {label}
            {id === 'aufgaben' && urgent.length > 0 && (
              <span className="tab-badge" aria-label={`${urgent.length} mit naher Frist`}>
                {urgent.length}
              </span>
            )}
          </button>
        ))}
      </nav>
    </SnackbarProvider>
  );
}
