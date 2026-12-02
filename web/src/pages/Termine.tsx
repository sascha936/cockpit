import { useRef, useState } from 'react';
import { ChevronRight, FileUp, RefreshCw } from 'lucide-react';
import { eventKey, formatDayLabel, formatDeadline, formatRelative, formatTime, urgentItems, type CalEvent } from '../../../shared/src/index';
import type { Tab } from '../App';
import { PasteButton } from '../components/PasteBox';
import { Empty, PageHeader, Section, useSnackbar } from '../components/ui';
import { importIcsText, importScriptableText, refreshGoogle, refreshIcsLinks } from '../lib/calendarActions';
import { readFileText } from '../lib/clipboard';
import { hasCalendarSource, useActionItems, useNow } from '../lib/derived';
import { useAppState } from '../lib/store';

function groupByDay(events: CalEvent[], now: Date): [string, CalEvent[]][] {
  const map = new Map<string, CalEvent[]>();
  for (const e of events) {
    const label = Date.parse(e.start) < now.getTime() && !e.allDay ? 'Jetzt' : formatDayLabel(new Date(e.start), now, true);
    if (!map.has(label)) map.set(label, []);
    map.get(label)!.push(e);
  }
  return [...map.entries()];
}

function lastImport(s: ReturnType<typeof useAppState>): string | null {
  const times = [s.local.scriptableImportedAt, s.local.googleImportedAt, ...s.local.icsSources.map((x) => x.importedAt)].filter(Boolean) as string[];
  if (!times.length) return null;
  const t = new Date(Math.max(...times.map((x) => Date.parse(x))));
  return `Stand ${t.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}, ${formatTime(t)}`;
}

export function TerminePage({ go }: { go: (t: Tab) => void }) {
  const s = useAppState();
  const now = useNow();
  const snack = useSnackbar();
  const { items, events } = useActionItems(now);
  const urgent = urgentItems(items, now);
  const flagged = new Map(items.filter((i) => !i.done && i.eventKey).map((i) => [i.eventKey!, i]));
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const canRefresh = !!s.secrets.googleClientId || s.local.icsSources.some((x) => x.kind === 'link');

  const paste = (t: string) => {
    try {
      const n = importScriptableText(t);
      snack(n === 1 ? '1 Termin übernommen' : `${n} Termine übernommen`);
    } catch (e) {
      snack((e as Error).message);
    }
  };

  const reload = async () => {
    setBusy(true);
    let failed = false;
    if (s.secrets.googleClientId) {
      try {
        await refreshGoogle(true);
      } catch (e) {
        failed = true;
        snack((e as Error).message);
      }
    }
    if (s.local.icsSources.some((x) => x.kind === 'link')) {
      const r = await refreshIcsLinks();
      if (r.failed) {
        failed = true;
        snack(`${r.failed} Kalender-Link nicht erreichbar`);
      }
    }
    setBusy(false);
    if (!failed) snack('Aktualisiert');
  };

  const onFile = async (f: File) => {
    try {
      const n = importIcsText(await readFileText(f), f.name.replace(/\.ics$/i, ''));
      snack(`${f.name}: ${n} Termine`);
    } catch (err) {
      snack((err as Error).message);
    }
  };

  const toolbar = (
    <div className="toolbar">
      <PasteButton label="Einfügen" onText={paste} />
      <button className="btn" onClick={() => fileRef.current?.click()}>
        <FileUp size={18} strokeWidth={1.75} aria-hidden />
        .ics-Datei
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".ics,text/calendar"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) onFile(f);
        }}
      />
    </div>
  );

  return (
    <>
      <PageHeader
        title="Termine"
        meta={lastImport(s) ?? undefined}
        actions={
          canRefresh && (
            <button className="icon-btn" onClick={reload} disabled={busy} aria-label="Termine aktualisieren">
              <RefreshCw size={22} strokeWidth={1.75} className={busy ? 'spin' : undefined} />
            </button>
          )
        }
      />

      {!hasCalendarSource(s) ? (
        <Section>
          <Empty title="Noch keine Termine" text="Termine kommen aus Scriptable („export-termine“), aus einer .ics-Datei oder aus Google Kalender (Einstellungen, Kalender).">
            {toolbar}
          </Empty>
        </Section>
      ) : (
        <>
          {toolbar}
          {urgent.length > 0 && (
            <Section
              title="Zu erledigen"
              action={
                <button className="section-link" onClick={() => go('aufgaben')}>
                  Alle
                </button>
              }
            >
              {urgent.slice(0, 3).map((i) => (
                <button key={i.id} className="row" onClick={() => go('aufgaben')}>
                  <span className="dot" aria-hidden />
                  <div className="row-main">
                    <div className="row-title ellipsis">{i.title}</div>
                    <div className="row-sub urgent">
                      {formatDeadline(new Date(i.deadline!), now)} · {formatRelative(new Date(i.deadline!), now)}
                    </div>
                  </div>
                  <ChevronRight size={18} className="row-chevron" aria-hidden />
                </button>
              ))}
            </Section>
          )}

          {events.length === 0 && (
            <Section>
              <Empty title="Keine Termine" text={`In den nächsten ${s.config.general.daysAhead} Tagen ist nichts eingetragen.`} />
            </Section>
          )}

          {groupByDay(events, now).map(([day, list]) => (
            <Section key={day} title={day}>
              {list.map((e) => {
                const f = flagged.get(eventKey(e));
                return (
                  <div key={eventKey(e)} className="row event">
                    <div className="event-time">{e.allDay ? 'ganzt.' : formatTime(new Date(e.start))}</div>
                    <div className="row-main">
                      <div className="row-title">{e.title}</div>
                      {(e.location || e.calendar) && <div className="row-sub ellipsis">{[e.location, e.calendar].filter(Boolean).join(' · ')}</div>}
                      {f && (
                        <div className="flag-line">
                          <span className="dot" aria-hidden />
                          {f.kind === 'regel' ? f.title : 'Rückmeldung'} bis {formatDeadline(new Date(f.deadline!), now)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </Section>
          ))}
        </>
      )}
    </>
  );
}
